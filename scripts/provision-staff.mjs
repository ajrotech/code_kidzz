import 'dotenv/config';
import { z } from 'zod';
import { getDb } from '../api/_db.js';

const values = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).toLowerCase(),
  role: z.enum(['ADMIN', 'TUTOR']),
}).safeParse({
  fullName: process.env.KIDEX_STAFF_NAME,
  email: process.env.KIDEX_STAFF_EMAIL,
  role: process.env.KIDEX_STAFF_ROLE || 'ADMIN',
});

if (!values.success) {
  console.error('Set KIDEX_STAFF_NAME and KIDEX_STAFF_EMAIL to the staff member’s verified Google account email.');
  process.exit(1);
}

if (process.env.DIRECT_URL) process.env.DATABASE_URL = process.env.DIRECT_URL;
const db = getDb();
try {
  await db.adminUser.create({ data: values.data, select: { id: true } });
  console.log('Staff account authorized for Google sign-in.');
} catch (error) {
  console.error(error.code === 'P2002' ? 'A staff account with that email already exists.' : 'Could not create staff account.');
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
