import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

let client;

export function getDb() {
  if (!process.env.DATABASE_URL) {
    throw Object.assign(new Error('This service is temporarily unavailable. Please try again later.'), { statusCode: 503 });
  }
  client ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 4, connectionTimeoutMillis: 5000 }, { schema: 'kidex' }),
  });
  return client;
}
