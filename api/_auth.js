import { createHash, randomBytes } from 'node:crypto';
import { getDb } from './_db.js';
import { httpError } from './_http.js';

const SESSION_COOKIE = 'kidex_session';
const SESSION_SECONDS = 8 * 60 * 60;
export const staffFields = { id: true, fullName: true, email: true, role: true, createdAt: true };

export function cookieValue(req, name) {
  const prefix = `${name}=`;
  return req.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(prefix))?.slice(prefix.length) ?? null;
}

export function authCookie(name, value, path, seconds) {
  const secure = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' ? '; Secure' : '';
  return `${name}=${value}; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure}`;
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function requestSessionHash(req) {
  const token = cookieValue(req, SESSION_COOKIE);
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? tokenHash(token) : null;
}

export async function createStaffSession(db, adminId) {
  const token = randomBytes(32).toString('base64url');
  await db.staffSession.create({
    data: { tokenHash: tokenHash(token), adminId, expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000) },
  });
  return authCookie(SESSION_COOKIE, token, '/', SESSION_SECONDS);
}

export async function revokeStaffSession(req) {
  const hash = requestSessionHash(req);
  if (hash) await getDb().staffSession.deleteMany({ where: { tokenHash: hash } });
  return authCookie(SESSION_COOKIE, '', '/', 0);
}

export async function requireAdmin(req, roles = ['ADMIN']) {
  const hash = requestSessionHash(req);
  if (!hash) throw httpError(401, 'Authentication required.');

  const session = await getDb().staffSession.findUnique({
    where: { tokenHash: hash },
    select: { expiresAt: true, admin: { select: staffFields } },
  });
  if (!session || session.expiresAt <= new Date()) throw httpError(401, 'Invalid or expired session.');
  if (!roles.includes(session.admin.role)) throw httpError(403, 'Insufficient permissions.');
  return session.admin;
}
