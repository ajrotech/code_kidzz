import { z } from 'zod';
import { requireAdmin } from '../_auth.js';
import { getDb } from '../_db.js';
import { handleError, httpError, methodNotAllowed, readJson, requireSameOrigin, sendJson } from '../_http.js';

const updateSchema = z.object({
  activateStudent: z.boolean().optional().default(false),
  status: z.enum(['NEW', 'CONTACTED', 'CONFIRMED']).optional(),
  verificationStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WAITLISTED']).optional(),
  notes: z.string().trim().max(3000).optional(),
  quote: z.object({
    status: z.enum(['NOT_SENT', 'SENT', 'ACCEPTED', 'DECLINED']),
    amountMinor: z.number().int().positive().max(2_000_000_000).nullable(),
    currency: z.enum(['PKR', 'USD']),
  }).refine(({ status, amountMinor }) => status === 'NOT_SENT' || amountMinor != null, {
    message: 'Enter a quote amount before changing its status.',
    path: ['amountMinor'],
  }).optional(),
});

export default async function handler(req, res) {
  if (!['PATCH', 'DELETE'].includes(req.method)) return methodNotAllowed(res, ['PATCH', 'DELETE']);

  try {
    requireSameOrigin(req);
    await requireAdmin(req, ['ADMIN']);
    const id = z.cuid().parse(req.query?.id);
    const db = getDb();

    if (req.method === 'PATCH') {
      const { quote, activateStudent, ...values } = updateSchema.parse(await readJson(req));
      const enrollment = await db.$transaction(async (tx) => {
        const updated = await tx.enrollment.update({ where: { id }, data: {
          ...values,
          ...(quote ? { quoteAmountMinor: quote.amountMinor, quoteCurrency: quote.currency, quoteStatus: quote.status } : {}),
        }, include: { student: { select: { id: true } } } });
        if (!activateStudent || updated.student) return updated;
        if (updated.status !== 'CONFIRMED' || updated.verificationStatus !== 'APPROVED') {
          throw httpError(409, 'Confirm enrollment and approve verification before adding the student.');
        }
        const student = await tx.student.upsert({
          where: { enrollmentId: id },
          create: {
            enrollmentId: id, fullName: updated.studentName, parentName: updated.parentName,
            email: updated.emailAddress, phone: updated.whatsappNumber, ageClass: updated.ageClass,
            assignedCourse: updated.selectedCourse,
          },
          update: {},
          select: { id: true },
        });
        return { ...updated, student };
      });
      return sendJson(res, 200, { enrollment });
    }

    await db.enrollment.delete({ where: { id } });
    return sendJson(res, 200, { ok: true });
  } catch (error) {
    return handleError(res, error);
  }
}
