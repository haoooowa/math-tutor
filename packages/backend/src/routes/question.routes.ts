import type { FastifyInstance } from 'fastify';
import { questionFilterSchema } from '@math-tutor/shared';
import { getDb } from '../config/database.js';
import { questions, knowledgePoints } from '../db/schema/index.js';
import { eq, and, gte, lte, ilike, desc, sql, count } from 'drizzle-orm';
import { getPagination, paginate } from '../utils/pagination.js';

export async function questionRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // GET /api/v1/questions — list/filter questions
  app.get('/', async (request) => {
    const db = getDb();
    const parsed = questionFilterSchema.safeParse(request.query);
    const filters = parsed.success ? parsed.data : { page: 1, limit: 20 };

    const conditions: ReturnType<typeof eq>[] = [];

    if (filters.knowledgePointId) {
      conditions.push(eq(questions.knowledgePointId, filters.knowledgePointId));
    }
    if (filters.difficultyMin !== undefined) {
      conditions.push(gte(questions.difficulty, String(filters.difficultyMin)));
    }
    if (filters.difficultyMax !== undefined) {
      conditions.push(lte(questions.difficulty, String(filters.difficultyMax)));
    }
    if (filters.type) {
      conditions.push(eq(questions.type, filters.type));
    }
    if (filters.cognitiveLevel) {
      conditions.push(eq(questions.cognitiveLevel, filters.cognitiveLevel));
    }
    if (filters.source) {
      conditions.push(eq(questions.source, filters.source));
    }
    if (filters.reviewed !== undefined) {
      conditions.push(eq(questions.reviewed, filters.reviewed));
    }
    if (filters.grade) {
      // Questions are linked to knowledge points which have grade levels
      conditions.push(
        sql`${questions.knowledgePointId} IN (
          SELECT id FROM knowledge_points WHERE grade_level = ${filters.grade}
        )`,
      );
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const [totalResult] = await db
      .select({ count: count() })
      .from(questions)
      .where(where);

    const total = Number(totalResult?.count ?? 0);

    // Get page
    const offset = (filters.page - 1) * filters.limit;
    const rows = await db
      .select({
        id: questions.id,
        type: questions.type,
        difficultyLabel: questions.difficultyLabel,
        cognitiveLevel: questions.cognitiveLevel,
        stem: questions.stem,
        tags: questions.tags,
        source: questions.source,
        knowledgePointCode: knowledgePoints.code,
        knowledgePointName: knowledgePoints.nameZh,
      })
      .from(questions)
      .leftJoin(knowledgePoints, eq(questions.knowledgePointId, knowledgePoints.id))
      .where(where)
      .orderBy(desc(questions.createdAt))
      .limit(filters.limit)
      .offset(offset);

    // Truncate long stems for list view
    const items = rows.map((q) => ({
      ...q,
      stem: q.stem.length > 120 ? q.stem.slice(0, 120) + '...' : q.stem,
    }));

    return paginate(items, total, filters.page, filters.limit);
  });

  // GET /api/v1/questions/:id — full question detail
  app.get('/:id', async (request, reply) => {
    const db = getDb();
    const { id } = request.params as { id: string };

    const [question] = await db
      .select()
      .from(questions)
      .where(eq(questions.id, id))
      .limit(1);

    if (!question) {
      return reply.status(404).send({ error: 'NotFound', message: '题目不存在' });
    }

    // Also fetch the knowledge point info
    const [kp] = await db
      .select({ code: knowledgePoints.code, nameZh: knowledgePoints.nameZh })
      .from(knowledgePoints)
      .where(eq(knowledgePoints.id, question.knowledgePointId))
      .limit(1);

    return {
      question: {
        ...question,
        knowledgePointCode: kp?.code,
        knowledgePointName: kp?.nameZh,
      },
    };
  });

  // GET /api/v1/questions/:id/solution — step-by-step solution only
  app.get('/:id/solution', async (request, reply) => {
    const db = getDb();
    const { id } = request.params as { id: string };

    const [q] = await db
      .select({
        id: questions.id,
        answer: questions.answer,
        solutionSteps: questions.solutionSteps,
      })
      .from(questions)
      .where(eq(questions.id, id))
      .limit(1);

    if (!q) {
      return reply.status(404).send({ error: 'NotFound', message: '题目不存在' });
    }

    return { solution: { answer: q.answer, steps: q.solutionSteps } };
  });
}
