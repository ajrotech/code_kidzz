import { z } from 'zod';
import { requireAdmin } from '../_auth.js';
import { getDb } from '../_db.js';
import { handleError, methodNotAllowed, readJson, sendJson } from '../_http.js';
import { enforceLimit, requestAddress } from '../_rate.js';
import programNames from '../../shared/programs.json' with { type: 'json' };

const enrollmentSchema = z.object({
  requestId: z.uuid(),
  studentName: z.string().trim().min(1, 'Enter your child’s first name.').max(80),
  parentName: z.string().trim().min(1, 'Enter your name.').max(100),
  ageClass: z.enum(['6–8 years', '9–11 years', '12–14 years', '15–16 years'], { error: 'Select an age range.' }),
  whatsappNumber: z.string().trim().max(22).regex(/^\+?[\d() -]+$/, 'Enter a valid phone number.')
    .transform((value) => value.replace(/[() -]/g, ''))
    .refine((value) => /^\+?\d{8,15}$/.test(value), 'Enter a valid phone number.'),
  emailAddress: z.string().trim().max(254).email('Enter a valid email address.').toLowerCase(),
  courseId: z.string().refine((value) => Object.hasOwn(programNames, value), 'Choose a program.'),
  guardianConsent: z.literal(true, { error: 'Parent or guardian consent is required.' }),
});

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      await requireAdmin(req, ['ADMIN']);
      const enrollments = await getDb().enrollment.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 51,
        include: { student: { select: { id: true } } },
        ...(typeof req.query?.cursor === 'string' ? { cursor: { id: req.query.cursor }, skip: 1 } : {}),
      });
      const nextCursor = enrollments.length > 50 ? enrollments[49].id : null;
      return sendJson(res, 200, { enrollments: enrollments.slice(0, 50), nextCursor });
    }

    if (req.method === 'POST') {
      const { courseId, guardianConsent, ...values } = enrollmentSchema.parse(await readJson(req));
      const db = getDb();
      const previous = await db.enrollment.findUnique({ where: { requestId: values.requestId }, select: { id: true } });
      if (previous) return sendJson(res, 200, { ok: true });

      await enforceLimit('enrollment', requestAddress(req), 20, 15);
      await db.enrollment.createMany({
        data: { ...values, selectedCourse: programNames[courseId], guardianConsentedAt: new Date() },
        skipDuplicates: true,
      });
      return sendJson(res, 201, { ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (error) {
    return handleError(res, error);
  }
}
