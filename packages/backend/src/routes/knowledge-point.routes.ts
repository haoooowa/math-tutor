import type { FastifyInstance } from 'fastify';
import { getDb } from '../config/database.js';
import { knowledgePoints } from '../db/schema/index.js';
import { eq, isNull, asc } from 'drizzle-orm';

export async function knowledgePointRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // GET /api/v1/curriculum/grades — list all grades with semester info
  app.get('/grades', async () => {
    const db = getDb();
    const rows = await db
      .select({
        gradeLevel: knowledgePoints.gradeLevel,
        semester: knowledgePoints.semester,
        count: knowledgePoints.id,
      })
      .from(knowledgePoints)
      .where(isNull(knowledgePoints.parentId))
      .groupBy(knowledgePoints.gradeLevel, knowledgePoints.semester)
      .orderBy(asc(knowledgePoints.gradeLevel), asc(knowledgePoints.semester));

    // Organize by grade
    const grades: Record<string, { semesters: { 上: number; 下: number }; total: number }> = {};
    for (const row of rows) {
      if (!grades[row.gradeLevel]) {
        grades[row.gradeLevel] = { semesters: { 上: 0, 下: 0 }, total: 0 };
      }
      grades[row.gradeLevel]!.semesters[row.semester as '上' | '下'] += 1;
      grades[row.gradeLevel]!.total += 1;
    }

    return { grades };
  });

  // GET /api/v1/curriculum/grades/:grade/knowledge-points — tree for a grade
  app.get('/grades/:grade/knowledge-points', async (request, reply) => {
    const db = getDb();
    const { grade } = request.params as { grade: string };

    const all = await db
      .select()
      .from(knowledgePoints)
      .where(eq(knowledgePoints.gradeLevel, grade as typeof knowledgePoints.gradeLevel.enumValues[number]))
      .orderBy(asc(knowledgePoints.sortOrder));

    // Build tree: root nodes (no parentId), nested children
    const rootNodes = all.filter((kp) => !kp.parentId);
    const childNodes = all.filter((kp) => kp.parentId);

    const tree = rootNodes.map((root) => ({
      ...root,
      children: childNodes
        .filter((child) => {
          // Match via code hierarchy: child code starts with parent code + '.'
          return child.code.startsWith(root.code + '.');
        })
        .sort((a, b) => a.sortOrder - b.sortOrder),
    }));

    return { knowledgePoints: tree };
  });

  // GET /api/v1/curriculum/knowledge-points/:id — single knowledge point detail
  app.get('/knowledge-points/:id', async (request, reply) => {
    const db = getDb();
    const { id } = request.params as { id: string };

    const [kp] = await db
      .select()
      .from(knowledgePoints)
      .where(eq(knowledgePoints.id, id))
      .limit(1);

    if (!kp) {
      return reply.status(404).send({ error: 'NotFound', message: '知识点不存在' });
    }

    // Get children
    const children = await db
      .select()
      .from(knowledgePoints)
      .where(eq(knowledgePoints.parentId, id))
      .orderBy(asc(knowledgePoints.sortOrder));

    return { knowledgePoint: { ...kp, children } };
  });

  // GET /api/v1/curriculum/search — search knowledge points
  app.get('/search', async (request) => {
    const db = getDb();
    const { q, grade } = request.query as { q?: string; grade?: string };

    let query = db.select().from(knowledgePoints);

    if (grade) {
      query = query.where(eq(knowledgePoints.gradeLevel, grade as typeof knowledgePoints.gradeLevel.enumValues[number])) as typeof query;
    }

    const results = await query.orderBy(asc(knowledgePoints.gradeLevel), asc(knowledgePoints.sortOrder));

    let filtered = results;
    if (q) {
      const search = q.toLowerCase();
      filtered = results.filter(
        (kp) =>
          kp.nameZh.toLowerCase().includes(search) ||
          kp.code.toLowerCase().includes(search),
      );
    }

    return { knowledgePoints: filtered.slice(0, 50) };
  });
}
