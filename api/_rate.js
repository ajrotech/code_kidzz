import { createHash } from 'node:crypto';
import { getDb } from './_db.js';
import { httpError } from './_http.js';

export function requestAddress(req) {
  const forwarded = process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] : undefined;
  return (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) || req.socket?.remoteAddress || 'unknown';
}

export async function enforceLimit(scope, key, maximum, minutes) {
  const id = createHash('sha256').update(`${scope}:${key}`).digest('hex');
  const duration = minutes * 60_000;
  const [result] = await getDb().$queryRaw`
    INSERT INTO "kidex"."RequestLimit" ("id", "count", "expiresAt")
      VALUES (${id}, 1, CURRENT_TIMESTAMP + (${duration}::bigint * interval '1 millisecond'))
    ON CONFLICT ("id") DO UPDATE
      SET "count" = CASE WHEN "RequestLimit"."expiresAt" <= CURRENT_TIMESTAMP THEN 1
                        ELSE LEAST("RequestLimit"."count", ${maximum}::integer) + 1 END,
          "expiresAt" = CASE WHEN "RequestLimit"."expiresAt" <= CURRENT_TIMESTAMP THEN EXCLUDED."expiresAt"
                            ELSE "RequestLimit"."expiresAt" END
      RETURNING "count"`;
  if (result.count > maximum) throw httpError(429, 'Too many requests. Please try again later.');
}
