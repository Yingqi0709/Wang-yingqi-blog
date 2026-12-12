import { redirect } from 'next/navigation';

type Query = Record<string, string | string[] | undefined>;

export default async function CommunityHome({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const params = new URLSearchParams();
  for (const key of ['q', 'mode', 'handle', 'returnTo']) {
    const value = query[key];
    if (typeof value === 'string') params.set(key, value);
  }
  const account = params.has('mode') || params.has('returnTo');
  redirect('/friends' + (params.size ? '?' + params : '') + (account ? '#account' : ''));
}
