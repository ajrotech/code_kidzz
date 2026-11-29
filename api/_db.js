import { rootCertificates } from 'node:tls';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import supabaseRootCa from './_supabase-ca.js';

let client;

function databaseConnection(connectionString) {
  const url = new URL(connectionString);
  if (!url.hostname.endsWith('.pooler.supabase.com') || url.searchParams.has('sslrootcert')) {
    return { connectionString };
  }

  // pg gives SSL URL flags precedence over the explicit TLS options.
  url.searchParams.delete('sslmode');
  return {
    connectionString: url.href,
    ssl: { ca: [...rootCertificates, supabaseRootCa], rejectUnauthorized: true },
  };
}

export function getDb() {
  if (!process.env.DATABASE_URL) {
    throw Object.assign(new Error('This service is temporarily unavailable. Please try again later.'), { statusCode: 503 });
  }
  client ??= new PrismaClient({
    adapter: new PrismaPg({
      ...databaseConnection(process.env.DATABASE_URL),
      max: 4,
      connectionTimeoutMillis: 5000,
    }, { schema: 'kidex' }),
  });
  return client;
}
