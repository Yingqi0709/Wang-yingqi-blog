import { createClient, type Client, type InValue, type Row } from '@libsql/client';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { siteConfig } from '../siteConfig';
import { legacyOwnerHandle, provisionCommunityOwner } from './communityOwner';

export type Member = { handle: string; nickname: string; bio: string; avatar: string; createdAt: number };
export type Relationship = 'self' | 'none' | 'incoming' | 'outgoing' | 'friends';
export type FriendshipAction = 'request' | 'accept' | 'decline' | 'cancel' | 'remove';
export type BlogPost = { id: number; title: string; body: string; createdAt: number };
export type BlogNote = { id: number; author: Member; body: string; createdAt: number };
export type ChatMessage = { id: number; sender: string; body: string; createdAt: number };
export type Thread = { member: Member; body: string; createdAt: number; unread: number };
export class CommunityError extends Error {}

export const SESSION_MAX_AGE = 30 * 24 * 3600;
const hour = 3600000;
let connection: Promise<Client> | undefined;

async function connect() {
  let url = process.env.COMMUNITY_DATABASE_URL;
  if (!url) {
    await mkdir(path.join(process.cwd(), 'manager_data', 'community'), { recursive: true });
    url = 'file:manager_data/community/community.db';
  }
  const db = createClient({ url, authToken: process.env.COMMUNITY_DATABASE_TOKEN });
  try {
    if (url.startsWith('file:')) {
      await db.execute('PRAGMA busy_timeout=5000');
      await db.execute('PRAGMA journal_mode=WAL');
    }
    await db.execute('PRAGMA foreign_keys=ON');
    await db.batch([
      `CREATE TABLE IF NOT EXISTS members (
        handle TEXT PRIMARY KEY, nickname TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '',
        salt TEXT NOT NULL, password_hash TEXT NOT NULL, created INTEGER NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS sessions (
        digest TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members(handle), expires INTEGER NOT NULL)`,
      'CREATE INDEX IF NOT EXISTS sessions_expire ON sessions(expires)',
      `CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL REFERENCES members(handle),
        title TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL)`,
      'CREATE INDEX IF NOT EXISTS posts_by_author ON posts(author, id)',
      `CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, host TEXT NOT NULL REFERENCES members(handle),
        author TEXT NOT NULL REFERENCES members(handle), body TEXT NOT NULL, created INTEGER NOT NULL)`,
      'CREATE INDEX IF NOT EXISTS notes_by_host ON notes(host, id)',
      `CREATE TABLE IF NOT EXISTS friendships (
        first TEXT NOT NULL REFERENCES members(handle), second TEXT NOT NULL REFERENCES members(handle),
        requester TEXT NOT NULL, accepted INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL,
        PRIMARY KEY(first, second), CHECK(first < second), CHECK(requester IN (first, second)))`,
      'CREATE INDEX IF NOT EXISTS friendships_second ON friendships(second, updated)',
      `CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT NOT NULL REFERENCES members(handle),
        recipient TEXT NOT NULL REFERENCES members(handle), body TEXT NOT NULL, created INTEGER NOT NULL,
        seen INTEGER NOT NULL DEFAULT 0, CHECK(sender <> recipient))`,
      'CREATE INDEX IF NOT EXISTS messages_pair ON messages(sender, recipient, id)',
      `CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT PRIMARY KEY, until_ms INTEGER NOT NULL, hits INTEGER NOT NULL)`,
      'CREATE INDEX IF NOT EXISTS limits_expiry ON rate_limits(until_ms)',
    ], 'write');
    const migration = await db.transaction('write');
    try {
      const columns = await migration.execute('PRAGMA table_info(members)');
      if (!columns.rows.some(row => row.name === 'avatar')) {
        await migration.execute("ALTER TABLE members ADD COLUMN avatar TEXT NOT NULL DEFAULT ''");
      }
      await provisionCommunityOwner(migration);
      await migration.commit();
    } finally {
      migration.close();
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function database() {
  connection ??= connect().catch(error => {
    connection = undefined;
    throw error;
  });
  return connection;
}

function member(row: Row): Member {
  return { handle: String(row.handle), nickname: String(row.nickname), bio: String(row.bio), avatar: String(row.avatar || ''), createdAt: Number(row.created) };
}

const publicColumns = 'm.handle, m.nickname, m.bio, m.avatar, m.created';
const cleanHandle = (value: string) => value.trim().toLowerCase();
const handlePattern = /^[a-z][a-z0-9_-]{2,23}$/;
const digest = (value: string) => createHash('sha256').update(value).digest('hex');

function field(input: string, name: string, max: number, optional = false) {
  const value = input.trim();
  if ((!optional && !value) || value.length > max) throw new CommunityError(`请填写${max}字以内的${name}。`);
  return value;
}

function deriveHash(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, Buffer.from(salt, 'hex'), 64, { N: 32768, r: 8, p: 2, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

async function rateLimit(scope: string, subject: string, limit: number, windowMs: number) {
  const db = await database();
  const now = Date.now();
  const [, result] = await db.batch([
    { sql: 'DELETE FROM rate_limits WHERE until_ms <= ?', args: [now] },
    {
      sql: `INSERT INTO rate_limits(key,until_ms,hits) VALUES(?,?,1)
        ON CONFLICT(key) DO UPDATE SET hits=hits+1 WHERE hits < ?`,
      args: [digest(scope + ':' + subject), now + windowMs, limit],
    },
  ], 'write');
  if (!result.rowsAffected) throw new CommunityError('操作太频繁，请稍后再试。');
}

function session(memberHandle: string) {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  const commands = [
    { sql: 'DELETE FROM sessions WHERE expires <= ?', args: [now] },
    { sql: 'INSERT INTO sessions(digest,member,expires) VALUES(?,?,?)', args: [digest(token), memberHandle, now + SESSION_MAX_AGE * 1000] },
  ];
  return { token, commands };
}

export async function registerAccount(input: string, nicknameInput: string, password: string, rateKey: string) {
  const handle = cleanHandle(input);
  if (!handlePattern.test(handle) || handle === 'messages') {
    throw new CommunityError('账号需为 3–24 个字符，以英文字母开头，可含数字、下划线和短横线。messages 为保留名称。');
  }
  if (handle === siteConfig.communityOwnerHandle || handle === legacyOwnerHandle) {
    throw new CommunityError('这个账号已为站主保留，请换一个。');
  }
  const nickname = field(nicknameInput, '昵称', 40);
  if (password.length < 8 || password.length > 128) throw new CommunityError('请使用 8–128 位密码。');
  await rateLimit('register', rateKey, 12, hour);
  const db = await database();
  const salt = randomBytes(16).toString('hex');
  const hash = await deriveHash(password, salt);
  const { token, commands } = session(handle);
  const createdAt = Date.now();
  try {
    await db.batch([
      { sql: 'INSERT INTO members(handle,nickname,salt,password_hash,created) VALUES(?,?,?,?,?)', args: [handle, nickname, salt, hash.toString('hex'), createdAt] },
      ...commands,
    ], 'write');
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed: members.handle')) {
      throw new CommunityError('这个账号已经有人使用，请换一个。');
    }
    throw error;
  }
  return { member: { handle, nickname, bio: '', avatar: '', createdAt }, token };
}

export async function loginAccount(input: string, password: string, rateKey: string) {
  const handle = cleanHandle(input);
  const invalid = () => new CommunityError('账号或密码不正确。');
  if (!handlePattern.test(handle) || !password.length || password.length > 128) throw invalid();
  await rateLimit('login-address', rateKey, 80, hour / 4);
  await rateLimit('login-account', handle, 20, hour / 4);
  const db = await database();
  const result = await db.execute({ sql: 'SELECT * FROM members WHERE handle=?', args: [handle] });
  const row = result.rows[0];
  const hash = await deriveHash(password, row ? String(row.salt) : '00'.repeat(16));
  const match = timingSafeEqual(hash, row ? Buffer.from(String(row.password_hash), 'hex') : Buffer.alloc(64));
  if (!row || !match) throw invalid();
  const { token, commands } = session(handle);
  await db.batch(commands, 'write');
  return { member: member(row), token };
}

export async function getSessionMember(token: string): Promise<Member | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const db = await database();
  const result = await db.execute({
    sql: `SELECT ${publicColumns} FROM sessions s JOIN members m ON m.handle=s.member WHERE s.digest=? AND s.expires>?`,
    args: [digest(token), Date.now()],
  });
  return result.rows[0] ? member(result.rows[0]) : null;
}

export async function revokeSession(token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return;
  const db = await database();
  await db.execute({ sql: 'DELETE FROM sessions WHERE digest=?', args: [digest(token)] });
}

export async function getMember(input: string): Promise<Member | null> {
  const db = await database();
  const result = await db.execute({ sql: `SELECT ${publicColumns} FROM members m WHERE handle=?`, args: [cleanHandle(input)] });
  return result.rows[0] ? member(result.rows[0]) : null;
}

export async function listDirectoryMembers(): Promise<Member[]> {
  const db = await database();
  const result = await db.execute(`SELECT ${publicColumns} FROM members m ORDER BY created DESC, handle`);
  return result.rows.map(member);
}

export async function searchMembers(input: string): Promise<Member[]> {
  const db = await database();
  const query = input.trim().toLowerCase().slice(0, 80);
  const result = await db.execute({
    sql: `SELECT ${publicColumns} FROM members m WHERE instr(handle,?)>0 OR instr(lower(nickname),?)>0
      ORDER BY (handle=?) DESC, created DESC, handle LIMIT 48`,
    args: [query, query, query],
  });
  return result.rows.map(member);
}

async function applyWrite(sql: string, args: InValue[], failure: string) {
  const db = await database();
  const result = await db.execute({ sql, args });
  if (!result.rowsAffected) throw new CommunityError(failure);
}

export async function updateProfile(actor: string, nickname: string, bio: string, avatar?: string) {
  const url = avatar?.trim();
  if (url) {
    const address = URL.canParse(url) ? new URL(url) : null;
    if (!address || url.length > 2048 || !['http:', 'https:'].includes(address.protocol) || address.username || address.password) {
      throw new CommunityError('请填写有效的 HTTP 或 HTTPS 头像链接。');
    }
  }
  await applyWrite('UPDATE members SET nickname=?, bio=?, avatar=COALESCE(?,avatar) WHERE handle=?',
    [field(nickname, '昵称', 40), field(bio, '个人简介', 300, true), url ?? null, actor], '没有找到这个账号。');
}

export async function publishPost(actor: string, title: string, body: string) {
  const values = [actor, field(title, '文章标题', 100), field(body, '文章正文', 12000), Date.now()];
  await rateLimit('post', actor, 25, hour);
  await applyWrite('INSERT INTO posts(author,title,body,created) VALUES(?,?,?,?)', values, '未能发表文章。');
}

export async function deletePost(actor: string, id: number) {
  await applyWrite('DELETE FROM posts WHERE author=? AND id=?', [actor, id], '文章不存在或无权删除。');
}

export async function leaveNote(actor: string, target: string, input: string) {
  const body = field(input, '留言', 1000);
  await rateLimit('note', actor, 40, hour);
  await applyWrite('INSERT INTO notes(host,author,body,created) SELECT handle,?,?,? FROM members WHERE handle=?',
    [actor, body, Date.now(), cleanHandle(target)], '对方的博客不存在。');
}

export async function deleteNote(actor: string, id: number) {
  await applyWrite('DELETE FROM notes WHERE id=? AND (author=? OR host=?)', [id, actor, actor], '留言不存在或无权删除。');
}

function pair(a: string, b: string) {
  return a < b ? [a, b] : [b, a];
}

export async function changeFriendship(actor: string, input: string, action: FriendshipAction) {
  const target = cleanHandle(input);
  if (actor === target) throw new CommunityError('这是你自己的主页。');
  const [first, second] = pair(actor, target);
  if (action === 'request') {
    await rateLimit('friend-request', actor, 40, hour);
    await applyWrite(`INSERT INTO friendships(first,second,requester,updated)
      SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM members WHERE handle=?) ON CONFLICT(first,second) DO NOTHING`,
      [first, second, actor, Date.now(), target], '账号不存在，或好友关系已变化，请刷新查看。');
    return;
  }
  if (action === 'accept') {
    await applyWrite('UPDATE friendships SET accepted=1, updated=? WHERE first=? AND second=? AND requester=? AND accepted=0',
      [Date.now(), first, second, target], '没有可接受的好友申请。');
    return;
  }
  if (action === 'remove') {
    await applyWrite('DELETE FROM friendships WHERE first=? AND second=? AND accepted=1',
      [first, second], '你们尚未成为好友。');
    return;
  }
  if (action !== 'decline' && action !== 'cancel') throw new CommunityError('未知的好友操作。');
  await applyWrite('DELETE FROM friendships WHERE first=? AND second=? AND requester=? AND accepted=0',
    [first, second, action === 'decline' ? target : actor], '申请已处理，请刷新查看。');
}

export async function getBlog(input: string, viewer?: string, postPage = 1, notePage = 1) {
  const handle = cleanHandle(input);
  const db = await database();
  const offset = (page: number, size: number) => (Number.isSafeInteger(page) && page > 0 ? Math.min(page, 1000000) - 1 : 0) * size;
  const [profile, relation, entries, guestbook] = await db.batch([
    { sql: `SELECT ${publicColumns} FROM members m WHERE handle=?`, args: [handle] },
    { sql: 'SELECT requester, accepted FROM friendships WHERE first=? AND second=?', args: pair(viewer || '', handle) },
    { sql: 'SELECT id,title,body,created FROM posts WHERE author=? ORDER BY id DESC LIMIT 11 OFFSET ?', args: [handle, offset(postPage, 10)] },
    { sql: `SELECT n.id,n.body,n.created AS noted,${publicColumns} FROM notes n JOIN members m ON m.handle=n.author
        WHERE n.host=? ORDER BY n.id DESC LIMIT 21 OFFSET ?`, args: [handle, offset(notePage, 20)] },
  ], 'read');
  if (!profile.rows[0]) return null;
  const link = relation.rows[0];
  let relationship: Relationship = 'none';
  if (handle === viewer) relationship = 'self';
  else if (link) relationship = link.accepted ? 'friends' : link.requester === viewer ? 'outgoing' : 'incoming';
  const posts: BlogPost[] = entries.rows.slice(0, 10).map(row => ({
    id: Number(row.id), title: String(row.title), body: String(row.body), createdAt: Number(row.created),
  }));
  const notes: BlogNote[] = guestbook.rows.slice(0, 20).map(row => ({
    id: Number(row.id), author: member(row), body: String(row.body), createdAt: Number(row.noted),
  }));
  return { member: member(profile.rows[0]), relationship, posts, notes, hasMorePosts: entries.rows.length > 10, hasMoreNotes: guestbook.rows.length > 20 };
}

const acceptedPair = 'EXISTS (SELECT 1 FROM friendships WHERE first=? AND second=? AND accepted=1)';

export async function sendMessage(actor: string, input: string, text: string) {
  const target = cleanHandle(input);
  const body = field(text, '私信', 2000);
  await rateLimit('message', actor, 180, hour);
  await applyWrite(`INSERT INTO messages(sender,recipient,body,created) SELECT ?,?,?,? WHERE ${acceptedPair}`,
    [actor, target, body, Date.now(), ...pair(actor, target)], '互为好友后才能发送私信。');
}

export async function getConversation(actor: string, input: string, beforeId?: number) {
  const target = cleanHandle(input);
  const db = await database();
  const sorted = pair(actor, target);
  const [profile, conversation] = await db.batch([
    { sql: `SELECT ${publicColumns} FROM members m WHERE handle=? AND ${acceptedPair}`, args: [target, ...sorted] },
    { sql: `SELECT id,sender,body,created,seen FROM messages WHERE ((sender=? AND recipient=?) OR (sender=? AND recipient=?))
        AND id<? AND ${acceptedPair} ORDER BY id DESC LIMIT 51`, args: [actor, target, target, actor, beforeId ?? Number.MAX_SAFE_INTEGER, ...sorted] },
  ], 'read');
  if (!profile.rows[0]) return null;
  const rows = conversation.rows.slice(0, 50);
  if (beforeId === undefined && rows.some(row => row.sender === target && !row.seen)) {
    await db.execute({ sql: `UPDATE messages SET seen=1 WHERE sender=? AND recipient=? AND id<=? AND seen=0 AND ${acceptedPair}`,
      args: [target, actor, Number(rows[0].id), ...sorted] });
  }
  const messages: ChatMessage[] = rows.reverse().map(row => ({
    id: Number(row.id), sender: String(row.sender), body: String(row.body), createdAt: Number(row.created),
  }));
  return { member: member(profile.rows[0]), messages, hasOlder: conversation.rows.length > 50 };
}

export async function getDashboard(actor: string) {
  const db = await database();
  const [relations, inbox] = await db.batch([
    { sql: `SELECT ${publicColumns}, f.requester, f.accepted FROM friendships f
        JOIN members m ON m.handle=CASE WHEN f.first=? THEN f.second ELSE f.first END
        WHERE f.first=? OR f.second=? ORDER BY f.updated DESC`, args: [actor, actor, actor] },
    { sql: `WITH threads AS (
        SELECT CASE WHEN sender=? THEN recipient ELSE sender END AS peer, MAX(id) AS last,
          SUM(CASE WHEN recipient=? AND seen=0 THEN 1 ELSE 0 END) AS unread
        FROM messages WHERE sender=? OR recipient=? GROUP BY peer
      ) SELECT ${publicColumns}, msg.body,msg.created AS sent, t.unread FROM threads t
      JOIN friendships f ON f.first=min(?,t.peer) AND f.second=max(?,t.peer) AND f.accepted=1
      JOIN members m ON m.handle=t.peer JOIN messages msg ON msg.id=t.last ORDER BY t.last DESC LIMIT 100`,
      args: [actor, actor, actor, actor, actor, actor] },
  ], 'read');
  const friends: Member[] = [], incoming: Member[] = [], outgoing: Member[] = [];
  for (const row of relations.rows) {
    if (row.accepted) friends.push(member(row));
    else if (row.requester === actor) outgoing.push(member(row));
    else incoming.push(member(row));
  }
  const threads: Thread[] = inbox.rows.map(row => ({
    member: member(row), body: String(row.body), createdAt: Number(row.sent), unread: Number(row.unread),
  }));
  return { friends, incoming, outgoing, threads };
}
