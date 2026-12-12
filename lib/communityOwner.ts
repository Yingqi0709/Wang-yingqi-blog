import type { Transaction } from '@libsql/client';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { siteConfig } from '../siteConfig';

export const legacyOwnerHandle = 'yingqi';
const migrationId = 'owner-wangyingqi-v1';

function configurationError(message: string) {
  console.error('[community]', message);
  return new Error(message);
}

async function readOwnerCredentials() {
  const file = path.join(process.cwd(), 'manager_data', 'community-owner.json');
  try {
    const credentials = JSON.parse(await readFile(file, 'utf8'));
    if (typeof credentials?.salt === 'string' && /^[0-9a-f]{32}$/.test(credentials.salt)
      && typeof credentials.passwordHash === 'string' && /^[0-9a-f]{128}$/.test(credentials.passwordHash)) {
      return { salt: credentials.salt as string, hash: credentials.passwordHash as string };
    }
  } catch (error) {
    if (!(error instanceof SyntaxError) && (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  throw configurationError('请在项目根目录配置有效的 manager_data/community-owner.json，然后重新打开友链。');
}

export async function provisionCommunityOwner(tx: Transaction) {
  const handle = siteConfig.communityOwnerHandle;
  await tx.execute('CREATE TABLE IF NOT EXISTS community_migrations (name TEXT PRIMARY KEY)');
  const done = await tx.execute({ sql: 'SELECT 1 FROM community_migrations WHERE name=?', args: [migrationId] });
  if (done.rows.length) return;

  const existing = await tx.execute({ sql: 'SELECT handle FROM members WHERE handle IN (?,?)', args: [legacyOwnerHandle, handle] });
  if (existing.rows.some(row => row.handle === handle)) {
    throw configurationError('站主的新账号名已被现有成员使用。请先处理重名账号，再迁移站主。');
  }
  const { salt, hash } = await readOwnerCredentials();
  if (existing.rows.length) {
    await tx.execute({
      sql: 'INSERT INTO members(handle,nickname,bio,avatar,created,salt,password_hash) SELECT ?,nickname,bio,avatar,created,?,? FROM members WHERE handle=?',
      args: [handle, salt, hash, legacyOwnerHandle],
    });
    const rename = [handle, legacyOwnerHandle];
    // A new parent row keeps foreign keys valid while ownership moves. A friend
    // can sort on either side of the new handle, even if they sorted before the old one.
    await tx.batch([
      { sql: 'UPDATE posts SET author=? WHERE author=?', args: rename },
      { sql: 'UPDATE notes SET host=? WHERE host=?', args: rename },
      { sql: 'UPDATE notes SET author=? WHERE author=?', args: rename },
      { sql: 'UPDATE messages SET sender=? WHERE sender=?', args: rename },
      { sql: 'UPDATE messages SET recipient=? WHERE recipient=?', args: rename },
      {
        sql: `INSERT INTO friendships(first,second,requester,accepted,updated)
          SELECT min(peer,?), max(peer,?), CASE requester WHEN ? THEN ? ELSE requester END, accepted, updated
          FROM (SELECT CASE first WHEN ? THEN second ELSE first END AS peer, requester, accepted, updated
                FROM friendships WHERE first=? OR second=?)`,
        args: [handle, handle, legacyOwnerHandle, handle, legacyOwnerHandle, legacyOwnerHandle, legacyOwnerHandle],
      },
      { sql: 'DELETE FROM friendships WHERE first=? OR second=?', args: [legacyOwnerHandle, legacyOwnerHandle] },
      { sql: 'DELETE FROM sessions WHERE member=?', args: [legacyOwnerHandle] },
      { sql: 'DELETE FROM members WHERE handle=?', args: [legacyOwnerHandle] },
    ]);
  } else {
    await tx.execute({
      sql: 'INSERT INTO members(handle,nickname,bio,salt,password_hash,created) VALUES(?,?,?,?,?,?)',
      args: [handle, siteConfig.authorName, siteConfig.bio, salt, hash, Date.now()],
    });
  }
  await tx.execute({ sql: 'INSERT INTO community_migrations(name) VALUES(?)', args: [migrationId] });
}
