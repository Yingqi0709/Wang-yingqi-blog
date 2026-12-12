import 'server-only';
import { cookies } from 'next/headers';
import { getSessionMember } from '@/lib/communityStore';

export const communityCookie = 'blog_community_session';

export async function currentMember() {
  const token = (await cookies()).get(communityCookie)?.value;
  return token ? getSessionMember(token) : null;
}
