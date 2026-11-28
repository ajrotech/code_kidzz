import { z } from 'zod';
import { requireAdmin } from './_auth.js';
import { getDb } from './_db.js';
import { handleError, methodNotAllowed, readJson, sendJson } from './_http.js';
import { enforceLimit, requestAddress } from './_rate.js';

const base = z.object({
  requestId: z.uuid(),
  contactName: z.string().trim().min(1).max(100),
  email: z.string().trim().max(254).email().toLowerCase(),
});
const inquirySchema = z.discriminatedUnion('kind', [
  base.extend({ kind: z.literal('CONTACT'), message: z.string().trim().min(1).max(2000) }),
  base.extend({
    kind: z.literal('SCHOOL'),
    schoolName: z.string().trim().min(1).max(120),
    role: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(30).optional(),
    studentCount: z.string().trim().max(30).optional(),
    programInterest: z.string().trim().max(100).optional(),
    message: z.string().trim().max(2000).optional(),
  }),
]);

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      const values = inquirySchema.parse(await readJson(req));
      const db = getDb();
      const previous = await db.inquiry.findUnique({ where: { requestId: values.requestId }, select: { id: true } });
      if (previous) return sendJson(res, 200, { ok: true });

      await enforceLimit('inquiry', requestAddress(req), 15, 15);
      await db.inquiry.createMany({ data: values, skipDuplicates: true });
      return sendJson(res, 201, { ok: true });
    }

    if (req.method === 'GET') {
      await requireAdmin(req, ['ADMIN']);
      const inquiries = await getDb().inquiry.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 51,
        ...(typeof req.query?.cursor === 'string' ? { cursor: { id: req.query.cursor }, skip: 1 } : {}),
      });
      const nextCursor = inquiries.length > 50 ? inquiries[49].id : null;
      return sendJson(res, 200, { inquiries: inquiries.slice(0, 50), nextCursor });
    }

    if (req.method === 'PATCH') {
      await requireAdmin(req, ['ADMIN']);
      const { id, contacted } = z.object({ id: z.cuid(), contacted: z.boolean() }).parse(await readJson(req));
      const inquiry = await getDb().inquiry.update({ where: { id }, data: { contacted } });
      return sendJson(res, 200, { inquiry });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
  } catch (error) {
    return handleError(res, error);
  }
}
