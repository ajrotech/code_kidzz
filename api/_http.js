import { ZodError } from 'zod';

const maxBodyBytes = 12_000;

export function sendJson(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(JSON.stringify(body));
}

export function methodNotAllowed(res, allowed) {
  return sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: allowed.join(', ') });
}

export function httpError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

export function requireSameOrigin(req) {
  const origin = req.headers.origin;
  if (origin && origin !== `https://${req.headers.host}` && !(process.env.NODE_ENV !== 'production' && origin === `http://${req.headers.host}`)) {
    throw httpError(403, 'This request must come from the KIDEX website.');
  }
}

export async function readJson(req) {
  requireSameOrigin(req);
  if (req.headers['content-type']?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    throw httpError(415, 'Send the request as JSON.');
  }
  if (Number(req.headers['content-length']) > maxBodyBytes) throw httpError(413, 'Request is too large.');

  if (req.body != null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    if (Buffer.byteLength(JSON.stringify(req.body)) > maxBodyBytes) throw httpError(413, 'Request is too large.');
    return req.body;
  }

  let raw = req.body?.toString();
  if (raw == null) {
    const chunks = [];
    let length = 0;
    for await (const chunk of req) {
      const data = Buffer.from(chunk);
      length += data.length;
      if (length > maxBodyBytes) throw httpError(413, 'Request is too large.');
      chunks.push(data);
    }
    raw = Buffer.concat(chunks).toString('utf8');
  }
  if (Buffer.byteLength(raw) > maxBodyBytes) throw httpError(413, 'Request is too large.');

  try {
    return JSON.parse(raw);
  } catch {
    throw httpError(400, 'Invalid JSON request body.');
  }
}

export function handleError(res, error) {
  if (error instanceof ZodError) {
    const fields = Object.fromEntries(error.issues.filter((issue) => issue.path.length).map((issue) => [issue.path[0], issue.message]));
    return sendJson(res, 400, { error: 'Please review your details and try again.', fields });
  }
  if (error.code === 'P2025') return sendJson(res, 404, { error: 'Record not found.' });
  if (error.code === 'P2002') return sendJson(res, 409, { error: 'A matching record already exists.' });
  const status = error.statusCode ?? 500;
  if (status >= 500) console.error('KIDEX API error', { status, name: error.name, code: error.code });
  return sendJson(res, status, {
    error: status === 500 ? 'This service is temporarily unavailable. Please try again later.' : error.message,
  });
}
