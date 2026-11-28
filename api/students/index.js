import { z } from 'zod';
import { requireAdmin } from '../_auth.js';
import { getDb } from '../_db.js';
import { handleError, methodNotAllowed, readJson, sendJson } from '../_http.js';

const studentSchema = z.object({
  fullName: z.string().trim().min(2),
  parentName: z.string().trim().min(2),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  phone: z.string().trim().min(6),
  ageClass: z.string().trim().min(1),
  assignedCourse: z.string().trim().min(1),
  enrollmentId: z.string().optional(),
  progress: z.number().int().min(0).max(100).optional().default(0),
  status: z.enum(['ACTIVE', 'PAUSED', 'COMPLETED', 'SUSPENDED']).optional().default('ACTIVE'),
});

export default async function handler(req, res) {
  try {
    const staff = await requireAdmin(req, ['ADMIN', 'TUTOR']);

    if (req.method === 'GET') {
      const students = await getDb().student.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 51,
        ...(typeof req.query?.cursor === 'string' ? { cursor: { id: req.query.cursor }, skip: 1 } : {}),
        ...(staff.role === 'TUTOR' ? {
          select: { id: true, fullName: true, assignedCourse: true, progress: true, status: true },
        } : {}),
      });
      const nextCursor = students.length > 50 ? students[49].id : null;
      return sendJson(res, 200, { students: students.slice(0, 50), nextCursor });
    }

    if (req.method === 'POST') {
      if (staff.role !== 'ADMIN') return sendJson(res, 403, { error: 'Insufficient permissions.' });
      const values = studentSchema.parse(await readJson(req));
      const student = await getDb().student.create({ data: values });
      return sendJson(res, 201, { student });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (error) {
    return handleError(res, error);
  }
}
