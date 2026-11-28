import { createClient } from '@supabase/supabase-js';
import { authCookie, cookieValue } from './_auth.js';
import { httpError } from './_http.js';

const callbackPath = '/api/auth/google';
const verifierCookie = 'kidex_pkce';
const storageKey = 'kidex-google';
const slot = (flowId) => `${storageKey}-flow-${flowId}-code-verifier`;
const proofFormat = /^([A-Za-z0-9_-]{8,64}):([A-Za-z0-9._~-]{43,128})$/;

function configuredUrl(value) {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error();
    if (url.protocol === 'https:') return url.origin;
    if (url.protocol === 'http:' && process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(url.hostname)) return url.origin;
  } catch {
    // Treat missing and malformed deployment configuration uniformly.
  }
  throw httpError(503, 'Google sign-in is temporarily unavailable.');
}

export function googleClient(proof) {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw httpError(503, 'Google sign-in is temporarily unavailable.');
  const appOrigin = configuredUrl(process.env.APP_ORIGIN);
  const supabaseUrl = configuredUrl(process.env.SUPABASE_URL);
  const values = new Map();
  if (proof) values.set(slot(proof.flowId), JSON.stringify(proof.verifier));
  const client = createClient(supabaseUrl, key, {
    auth: {
      storageKey,
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storage: {
        getItem: (name) => values.get(name) ?? null,
        setItem: (name, value) => { values.set(name, value); },
        removeItem: (name) => { values.delete(name); },
      },
    },
  });
  return {
    client,
    supabaseUrl,
    redirectTo: new URL(callbackPath, appOrigin).href,
    verifier: (flowId) => JSON.parse(values.get(slot(flowId)) ?? 'null'),
  };
}

export function oauthCookie(proof) {
  const value = proof ? `${proof.flowId}:${proof.verifier}` : '';
  if (proof && !proofFormat.test(value)) throw httpError(503, 'Google sign-in is temporarily unavailable.');
  return authCookie(verifierCookie, value, callbackPath, proof ? 600 : 0);
}

export function readVerifier(req) {
  const result = proofFormat.exec(cookieValue(req, verifierCookie) ?? '');
  return result ? { flowId: result[1], verifier: result[2] } : null;
}

export function verifiedGoogleEmail(user) {
  const email = user?.email?.trim().toLowerCase();
  const googleIdentity = user?.identities?.find(({ provider }) => provider === 'google');
  const identityEmail = googleIdentity?.identity_data?.email;
  if (!email || typeof identityEmail !== 'string' || googleIdentity.identity_data.email_verified !== true) return null;
  return identityEmail.trim().toLowerCase() === email ? email : null;
}
