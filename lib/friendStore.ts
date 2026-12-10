import { createClient, LibsqlError, type Client } from '@libsql/client';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { FriendInputError, type Friend, type FriendRecord } from './friendLinks';

let connection: Promise<Client> | undefined;

async function connect() {
  let url = process.env.FRIENDS_DATABASE_URL;
  if (!url) {
    const directory = path.join(process.cwd(), 'manager_data', 'friends');
    await mkdir(directory, { recursive: true });
    url = 'file:manager_data/friends/links.db';
  }
  const client = createClient({ url, authToken: process.env.FRIENDS_DATABASE_TOKEN });
  try {
    await client.batch([
      'CREATE TABLE IF NOT EXISTS friends (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, url TEXT NOT NULL UNIQUE, avatar TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN (\'pending\',\'published\')))',
      // Earlier versions seeded a demo with a fixed id. Submitted sites use UUIDs.
      "DELETE FROM friends WHERE id='prts' AND url='https://prts.wiki/'",
    ], 'write');
    return client;
  } catch (error) {
    client.close();
    throw error;
  }
}

function database() {
  connection ??= connect().catch(error => { connection = undefined; throw error; });
  return connection;
}

export async function listFriends(publicOnly: boolean): Promise<FriendRecord[]> {
  const client = await database();
  const filter = publicOnly ? "WHERE status='published'" : '';
  const result = await client.execute(`SELECT id,name,description,url,avatar,status FROM friends ${filter} ORDER BY rowid DESC`);
  return result.rows.map(row => ({
    id: String(row.id), name: String(row.name), description: String(row.description),
    url: String(row.url), avatar: String(row.avatar), status: row.status === 'published' ? 'published' : 'pending',
  }));
}

export async function writeFriend(friend: Omit<Friend, 'id'>, existingId?: string) {
  const client = await database();
  const values = [friend.name, friend.description, friend.url, friend.avatar];
  try {
    const result = existingId
      ? await client.execute({ sql: 'UPDATE friends SET name=?,description=?,url=?,avatar=? WHERE id=?', args: [...values, existingId] })
      : await client.execute({ sql: "INSERT INTO friends (name,description,url,avatar,id,status) VALUES (?,?,?,?,?,'pending')", args: [...values, randomUUID()] });
    if (!result.rowsAffected) throw new FriendInputError('这条友链已被移除，请刷新列表。');
  } catch (error) {
    if (error instanceof LibsqlError && error.code.startsWith('SQLITE_CONSTRAINT') && error.message.includes('friends.url')) {
      throw new FriendInputError('这个网址已经收录或正在等待审核。');
    }
    throw error;
  }
}

export async function moderateFriend(id: string, approve: boolean) {
  const client = await database();
  const result = await client.execute({
    sql: approve ? "UPDATE friends SET status='published' WHERE id=? AND status='pending'" : 'DELETE FROM friends WHERE id=?',
    args: [id],
  });
  if (!result.rowsAffected) throw new FriendInputError('这条友链已发生变化，请刷新列表。');
}
