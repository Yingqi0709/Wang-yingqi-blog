'use server';

import { cookies, headers } from 'next/headers';
import { createHash, timingSafeEqual } from 'node:crypto';
import { siteConfig } from '@/siteConfig';
import {
  CommunityError, SESSION_MAX_AGE, registerAccount, loginAccount, revokeSession, updateProfile,
  publishPost, deletePost, leaveNote, deleteNote, changeFriendship, sendMessage,
} from '@/lib/communityStore';
import { communityCookie, currentMember } from './server';

export type ActionResult = { ok: boolean; message: string; redirectTo?: string };

function read(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}

function checkOwnerKey(handle: string, key: string) {
  if (handle !== siteConfig.communityOwnerHandle) return;
  const configured = process.env.FRIENDS_ADMIN_KEY;
  if (!configured) throw new CommunityError('这个账号已为站主保留。请先在服务器设置友链管理密钥。');
  const hash = (value: string) => createHash('sha256').update(value).digest();
  if (!timingSafeEqual(hash(key), hash(configured))) throw new CommunityError('这个账号已为站主保留，请核对管理密钥。');
}

function returnPath(path: string, fallback: string) {
  if (/^\/community\/?(?:#inbox)?$/.test(path)) return path.replace('/community', '/friends');
  if (/^\/friends\/?(?:#inbox)?$/.test(path)) return path;
  return /^\/community\/(?:messages\/)?[a-z][a-z0-9_-]{2,23}\/?(?:#guestbook)?$/.test(path) ? path : fallback;
}

async function runAction(form: FormData): Promise<ActionResult> {
  const action = read(form, 'action');
  const handle = read(form, 'handle').trim().toLowerCase();
  const ok = (message: string, redirectTo?: string) => ({ ok: true, message, redirectTo });
  const jar = await cookies();

  if (action === 'logout') {
    await revokeSession(jar.get(communityCookie)?.value || '');
    jar.delete(communityCookie);
    return ok('已退出登录。', '/friends');
  }
  if (action === 'register' || action === 'login') {
    const h = await headers();
    const ip = h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local';
    if (action === 'register') checkOwnerKey(handle, read(form, 'ownerKey'));
    const password = read(form, 'password');
    const session = action === 'register'
      ? await registerAccount(handle, read(form, 'nickname'), password, ip)
      : await loginAccount(handle, password, ip);
    const secure = h.get('origin')?.startsWith('https://') || h.get('x-forwarded-proto')?.split(',')[0].trim() === 'https';
    jar.set(communityCookie, session.token, { httpOnly: true, secure: !!secure, sameSite: 'lax', path: '/', maxAge: SESSION_MAX_AGE });
    const destination = action === 'register' ? '/community/' + session.member.handle : '/friends';
    return ok(action === 'register' ? '你的博客已创建。' : '已登录。', returnPath(read(form, 'returnTo'), destination));
  }

  const actor = (await currentMember())?.handle;
  if (!actor) throw new CommunityError('请先登录，再进行这个操作。');
  const body = read(form, 'body');
  switch (action) {
    case 'profile':
      await updateProfile(actor, read(form, 'nickname'), read(form, 'bio'), form.has('avatar') && actor !== siteConfig.communityOwnerHandle ? read(form, 'avatar') : undefined);
      return ok('个人资料已保存。');
    case 'post':
      await publishPost(actor, read(form, 'title'), body);
      return ok('文章已发表。');
    case 'deletePost':
      await deletePost(actor, Number(read(form, 'id')));
      return ok('文章已删除。');
    case 'note':
      await leaveNote(actor, handle, body);
      return ok('留言已发表。');
    case 'deleteNote':
      await deleteNote(actor, Number(read(form, 'id')));
      return ok('留言已删除。');
    case 'request': case 'accept': case 'decline': case 'cancel': case 'remove':
      await changeFriendship(actor, handle, action);
      return ok({ request: '好友申请已发送。', accept: '已成为好友，可以发私信了。', decline: '已拒绝申请。', cancel: '已撤回申请。', remove: '已解除好友关系。' }[action]);
    case 'message':
      await sendMessage(actor, handle, body);
      return ok('私信已发送。');
    default:
      throw new CommunityError('请刷新后重试。');
  }
}

export async function communityAction(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  try {
    return await runAction(form);
  } catch (error) {
    if (error instanceof CommunityError) return { ok: false, message: error.message };
    console.error('Community request failed', error instanceof Error ? error.name : 'unknown');
    return { ok: false, message: '暂时无法保存，请稍后再试。' };
  }
}
