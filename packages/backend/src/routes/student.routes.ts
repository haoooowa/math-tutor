import type { FastifyInstance } from 'fastify';
import { studentCreateSchema, studentUpdateSchema } from '@math-tutor/shared';
import { getDb } from '../config/database.js';
import { students, assessmentResults } from '../db/schema/index.js';
import { eq, and, desc, sql } from 'drizzle-orm';

export async function studentRoutes(app: FastifyInstance) {
  // All routes require authentication
  app.addHook('onRequest', app.authenticate);

  // GET /api/v1/students — List students for current user
  app.get('/', async (request) => {
    const db = getDb();
    const userId = request.user.sub;

    const result = await db.select({
      id: students.id,
      name: students.name,
      grade: students.grade,
      school: students.school,
      notes: students.notes,
      createdAt: students.createdAt,
      updatedAt: students.updatedAt,
    })
      .from(students)
      .where(eq(students.userId, userId))
      .orderBy(desc(students.updatedAt));

    return { students: result };
  });

  // POST /api/v1/students — Create a new student
  app.post('/', async (request, reply) => {
    const parsed = studentCreateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '学生信息校验失败',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const db = getDb();
    const userId = request.user.sub;

    const [student] = await db.insert(students)
      .values({
        userId,
        name: parsed.data.name,
        grade: parsed.data.grade,
        school: parsed.data.school || undefined,
        notes: parsed.data.notes || undefined,
      })
      .returning();

    return reply.status(201).send({ student });
  });

  // GET /api/v1/students/:id — Get student detail with latest assessment
  app.get('/:id', async (request, reply) => {
    const db = getDb();
    const userId = request.user.sub;
    const { id } = request.params as { id: string };

    const [student] = await db.select()
      .from(students)
      .where(and(eq(students.id, id), eq(students.userId, userId)))
      .limit(1);

    if (!student) {
      return reply.status(404).send({ error: 'NotFound', message: '学生不存在' });
    }

    // Get latest assessment result
    const [latestAssessment] = await db.select({
      id: assessmentResults.id,
      overallScore: assessmentResults.overallScore,
      generatedAt: assessmentResults.generatedAt,
    })
      .from(assessmentResults)
      .innerJoin(
        sql`assessments`,
        sql`assessments.id = assessment_results.assessment_id`,
      )
      .where(
        and(
          sql`assessments.student_id = ${id}`,
          sql`assessments.status = 'evaluated'`,
        ),
      )
      .orderBy(desc(assessmentResults.generatedAt))
      .limit(1);

    return {
      student: {
        ...student,
        latestAssessment: latestAssessment || null,
      },
    };
  });

  // PUT /api/v1/students/:id — Update student profile
  app.put('/:id', async (request, reply) => {
    const parsed = studentUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '学生信息校验失败',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const db = getDb();
    const userId = request.user.sub;
    const { id } = request.params as { id: string };

    // Verify ownership
    const [existing] = await db.select({ id: students.id })
      .from(students)
      .where(and(eq(students.id, id), eq(students.userId, userId)))
      .limit(1);

    if (!existing) {
      return reply.status(404).send({ error: 'NotFound', message: '学生不存在' });
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.grade !== undefined) updateData.grade = parsed.data.grade;
    if (parsed.data.school !== undefined) updateData.school = parsed.data.school || null;
    if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes || null;

    const [updated] = await db.update(students)
      .set(updateData)
      .where(eq(students.id, id))
      .returning();

    return { student: updated };
  });

  // DELETE /api/v1/students/:id — Archive a student
  app.delete('/:id', async (request, reply) => {
    const db = getDb();
    const userId = request.user.sub;
    const { id } = request.params as { id: string };

    const [existing] = await db.select({ id: students.id })
      .from(students)
      .where(and(eq(students.id, id), eq(students.userId, userId)))
      .limit(1);

    if (!existing) {
      return reply.status(404).send({ error: 'NotFound', message: '学生不存在' });
    }

    await db.delete(students).where(eq(students.id, id));

    return { success: true, message: '学生已删除' };
  });

  // GET /api/v1/students/:id/assessment-history
  app.get('/:id/assessment-history', async (request, reply) => {
    const db = getDb();
    const userId = request.user.sub;
    const { id } = request.params as { id: string };

    // Verify student belongs to user
    const [student] = await db.select({ id: students.id, name: students.name })
      .from(students)
      .where(and(eq(students.id, id), eq(students.userId, userId)))
      .limit(1);

    if (!student) {
      return reply.status(404).send({ error: 'NotFound', message: '学生不存在' });
    }

    const assessmentRows = await db.execute(sql`
      SELECT
        a.id,
        a.type,
        a.grade_level as "gradeLevel",
        a.status,
        a.started_at as "startedAt",
        a.completed_at as "completedAt",
        ar.overall_score as "overallScore",
        ar.generated_at as "evaluatedAt"
      FROM assessments a
      LEFT JOIN assessment_results ar ON ar.assessment_id = a.id
      WHERE a.student_id = ${id}
      ORDER BY a.created_at DESC
      LIMIT 50
    `);

    return {
      student: { id: student.id, name: student.name },
      assessments: (assessmentRows as unknown as Record<string, unknown>[]),
    };
  });
}
