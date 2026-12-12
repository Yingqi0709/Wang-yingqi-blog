'use server';

import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { FriendInputError, readFriend, type FriendRecord } from '@/lib/friendLinks';
import { listFriends, moderateFriend, writeFriend } from '@/lib/friendStore';
import { currentMember } from '@/app/community/server';
import { siteConfig } from '@/siteConfig';

function errorMessage(error: unknown) {
  if (error instanceof FriendInputError) return error.message;
  console.error('友链存储操作失败', error instanceof Error ? error.name : 'unknown');
  return '暂时无法保存或读取友链，请稍后重试。';
}

export async function applyForLink(form: FormData) {
  try {
    if (!await currentMember()) return { ok: false, message: '请先登录博友账号，再申请友链。' };
    await writeFriend(readFriend(form));
    return { ok: true, message: '申请已收到，通过后会出现在友链页。' };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

type ReviewResult = { ok: true; records: FriendRecord[] } | { ok: false; message: string };

export async function reviewLinks(key: string, form?: FormData): Promise<ReviewResult> {
  if ((await currentMember())?.handle !== siteConfig.communityOwnerHandle) return { ok: false, message: '请先使用站主账号登录。' };
  const configuredKey = process.env.FRIENDS_ADMIN_KEY;
  const hash = (value: string) => createHash('sha256').update(value).digest();
  if (!configuredKey || typeof key !== 'string' || !timingSafeEqual(hash(key), hash(configuredKey))) {
    return { ok: false, message: '管理密钥无效，请重新输入。' };
  }
  try {
    if (form) {
      const action = form.get('action');
      const id = form.get('id');
      if (typeof id !== 'string' || !id || id.length > 80) throw new FriendInputError('请选择要管理的友链。');
      if (action === 'edit') await writeFriend(readFriend(form), id);
      else if (action === 'approve' || action === 'remove') await moderateFriend(id, action === 'approve');
      else throw new FriendInputError('请选择有效的操作。');
      revalidatePath('/friends');
    }
    return { ok: true, records: await listFriends(false) };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}
