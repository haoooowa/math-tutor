import type { FastifyInstance } from 'fastify';
import { getDb } from '../config/database.js';
import { questions, ppts, users, examPapers } from '../db/schema/index.js';
import { eq, desc, sql, count } from 'drizzle-orm';

/**
 * Admin routes — content review dashboard, stats.
 * Only accessible by users with role 'tutor' or 'admin'.
 */
export async function adminRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // Middleware: only tutor/admin can access admin routes
  app.addHook('onRequest', async (request, reply) => {
    if (request.user.role !== 'tutor' && request.user.role !== 'admin') {
      return reply.status(403).send({ error: 'Forbidden', message: '仅家教和管理员可访问' });
    }
  });

  // GET /api/v1/admin/stats — dashboard overview
  app.get('/stats', async () => {
    const db = getDb();

    const [totalQuestions] = await db.select({ count: count() }).from(questions);
    const [totalPPTs] = await db.select({ count: count() }).from(ppts);
    const [totalPapers] = await db.select({ count: count() }).from(examPapers);
    const [unreviewedQuestions] = await db
      .select({ count: count() })
      .from(questions)
      .where(eq(questions.reviewed, false));
    const [unreviewedPPTs] = await db
      .select({ count: count() })
      .from(ppts)
      .where(eq(ppts.reviewed, false));

    return {
      stats: {
        totalQuestions: Number(totalQuestions?.count ?? 0),
        unreviewedQuestions: Number(unreviewedQuestions?.count ?? 0),
        totalPPTs: Number(totalPPTs?.count ?? 0),
        unreviewedPPTs: Number(unreviewedPPTs?.count ?? 0),
        totalPapers: Number(totalPapers?.count ?? 0),
      },
    };
  });

  // GET /api/v1/admin/review-queue — list items needing review
  app.get('/review-queue', async (request) => {
    const db = getDb();
    const { type } = request.query as { type?: string };

    const results: { type: string; items: unknown[] }[] = [];

    if (!type || type === 'questions') {
      const qs = await db
        .select({
          id: questions.id,
          stem: questions.stem,
          answer: questions.answer,
          source: questions.source,
          difficultyLabel: questions.difficultyLabel,
          createdAt: questions.createdAt,
        })
        .from(questions)
        .where(eq(questions.reviewed, false))
        .orderBy(desc(questions.createdAt))
        .limit(50);

      results.push({ type: 'questions', items: qs });
    }

    if (!type || type === 'ppts') {
      const ps = await db
        .select({
          id: ppts.id,
          title: ppts.title,
          description: ppts.description,
          source: ppts.source,
          createdAt: ppts.createdAt,
        })
        .from(ppts)
        .where(eq(ppts.reviewed, false))
        .orderBy(desc(ppts.createdAt))
        .limit(50);

      results.push({ type: 'ppts', items: ps });
    }

    return { reviewQueue: results };
  });

  // POST /api/v1/admin/review — approve or reject content
  app.post('/review', async (request, reply) => {
    const { type, id, approved } = request.body as {
      type: 'question' | 'ppt';
      id: string;
      approved: boolean;
    };

    if (!type || !id) {
      return reply.status(400).send({ error: 'ValidationError', message: '缺少参数' });
    }

    const db = getDb();

    if (type === 'question') {
      await db
        .update(questions)
        .set({ reviewed: approved })
        .where(eq(questions.id, id));
    } else if (type === 'ppt') {
      await db
        .update(ppts)
        .set({ reviewed: approved })
        .where(eq(ppts.id, id));
    }

    return { success: true, message: approved ? '已通过审核' : '已驳回' };
  });
}
