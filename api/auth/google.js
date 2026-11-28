import { createStaffSession } from '../_auth.js';
import { getDb } from '../_db.js';
import { googleClient, oauthCookie, readVerifier, verifiedGoogleEmail } from '../_google.js';
import { handleError, methodNotAllowed, requireSameOrigin } from '../_http.js';
import { enforceLimit, requestAddress } from '../_rate.js';

function redirect(res, location, cookies) {
  res.writeHead(303, {
    Location: location,
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'Set-Cookie': cookies,
  });
  res.end();
}

async function start(req, res) {
  requireSameOrigin(req);
  const oauth = googleClient();
  await enforceLimit('google-signin', requestAddress(req), 25, 15);
  const { data, error } = await oauth.client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: oauth.redirectTo, queryParams: { prompt: 'select_account' } },
  });
  const flowId = data?.flowId;
  const verifier = flowId && oauth.verifier(flowId);
  if (error || !data?.url || !verifier || new URL(data.url).origin !== oauth.supabaseUrl) {
    return redirect(res, '/admin?auth=unavailable', [oauthCookie()]);
  }
  return redirect(res, data.url, [oauthCookie({ flowId, verifier })]);
}

async function finish(req, res) {
  const clear = oauthCookie();
  const proof = readVerifier(req);
  const code = new URL(req.url, 'http://localhost').searchParams.get('code');
  if (!code || code.length > 512 || !proof) return redirect(res, '/admin?auth=retry', [clear]);

  const { client } = googleClient(proof);
  const { data, error } = await client.auth.exchangeCodeForSession(code, { flowId: proof.flowId });
  if (error || !data?.user) return redirect(res, '/admin?auth=retry', [clear]);
  const user = data.user;
  const email = verifiedGoogleEmail(user);
  // KIDEX only needs the one-time identity assertion. Drop the broker session.
  await client.auth.signOut({ scope: 'local' }).catch(() => undefined);

  if (!email) return redirect(res, '/admin?auth=denied', [clear]);
  const cookie = await getDb().$transaction(async (tx) => {
    const staff = await tx.adminUser.findUnique({ where: { email }, select: { id: true } });
    if (!staff) return null;
    const { count } = await tx.adminUser.updateMany({
      where: { id: staff.id, OR: [{ authUserId: null }, { authUserId: user.id }] },
      data: { authUserId: user.id },
    });
    if (!count) return null;
    await tx.loginHistory.create({
      data: { adminId: staff.id, success: true, userAgent: req.headers['user-agent']?.slice(0, 300) },
    });
    return createStaffSession(tx, staff.id);
  });
  if (!cookie) return redirect(res, '/admin?auth=denied', [clear]);
  return redirect(res, '/admin', [clear, cookie]);
}

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') return await start(req, res);
    if (req.method === 'GET') return await finish(req, res);
    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (error) {
    if (error.statusCode === 403) return handleError(res, error);
    if (error.statusCode === 429) return redirect(res, '/admin?auth=limited', [oauthCookie()]);
    console.error('KIDEX Google sign-in error', { name: error.name, code: error.code });
    return redirect(res, '/admin?auth=unavailable', [oauthCookie()]);
  }
}
