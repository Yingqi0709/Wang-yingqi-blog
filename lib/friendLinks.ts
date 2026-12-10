export type Friend = {
  id: string;
  name: string;
  description: string;
  url: string;
  avatar: string;
};

export type FriendRecord = Friend & { status: 'pending' | 'published' };

export class FriendInputError extends Error {}

function field(form: FormData, key: string, label: string, limit: number, optional = false) {
  const value = form.get(key) ?? '';
  if (typeof value !== 'string' || value.length > limit || (!optional && !value.trim())) {
    throw new FriendInputError(`请检查${label}，最多可填 ${limit} 个字符。`);
  }
  return value.trim();
}

function webAddress(value: string, label: string) {
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new FriendInputError(`请填写以 https:// 或 http:// 开头的${label}。`);
  }
  return url.href;
}

export function readFriend(form: FormData): Omit<Friend, 'id'> {
  const name = field(form, 'name', '站点名称', 50);
  const description = field(form, 'description', '站点简介', 160);
  const url = webAddress(field(form, 'url', '站点网址', 2048), '站点网址');
  const avatar = field(form, 'avatar', '头像链接', 2048, true);
  return { name, description, url, avatar: avatar ? webAddress(avatar, '头像链接') : '' };
}
