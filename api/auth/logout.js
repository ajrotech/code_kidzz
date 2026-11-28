import { revokeStaffSession } from '../_auth.js';
import { handleError, methodNotAllowed, requireSameOrigin, sendJson } from '../_http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    requireSameOrigin(req);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': await revokeStaffSession(req) });
  } catch (error) {
    return handleError(res, error);
  }
}
