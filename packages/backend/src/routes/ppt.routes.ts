import type { FastifyInstance } from 'fastify';
import { getDb } from '../config/database.js';
import { ppts, knowledgePoints } from '../db/schema/index.js';
import { eq, asc, desc } from 'drizzle-orm';
import {
  buildConceptIntroPPT,
  buildWorkedExamplePPT,
  buildTopicReviewPPT,
  buildErrorAnalysisPPT,
} from '../services/ppt/template-engine.js';
import { GRADE_INFO } from '@math-tutor/shared';

export async function pptRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // GET /api/v1/ppts — list available PPTs
  app.get('/', async (request) => {
    const db = getDb();
    const { knowledgePointId, grade } = request.query as {
      knowledgePointId?: string;
      grade?: string;
    };

    let query = db
      .select({
        id: ppts.id,
        title: ppts.title,
        description: ppts.description,
        gradeLevel: ppts.gradeLevel,
        pageCount: ppts.pageCount,
        source: ppts.source,
        reviewed: ppts.reviewed,
        createdAt: ppts.createdAt,
        knowledgePointName: knowledgePoints.nameZh,
        knowledgePointCode: knowledgePoints.code,
      })
      .from(ppts)
      .leftJoin(knowledgePoints, eq(ppts.knowledgePointId, knowledgePoints.id));

    if (knowledgePointId) {
      query = query.where(eq(ppts.knowledgePointId, knowledgePointId)) as typeof query;
    }
    if (grade) {
      query = query.where(eq(ppts.gradeLevel, grade as typeof ppts.gradeLevel.enumValues[number])) as typeof query;
    }

    const results = await query
      .where(eq(ppts.reviewed, true))
      .orderBy(desc(ppts.createdAt))
      .limit(50);

    return { ppts: results };
  });

  // GET /api/v1/ppts/:id — get PPT metadata + download URL
  app.get('/:id', async (request, reply) => {
    const db = getDb();
    const { id } = request.params as { id: string };

    const [ppt] = await db
      .select()
      .from(ppts)
      .where(eq(ppts.id, id))
      .limit(1);

    if (!ppt) {
      return reply.status(404).send({ error: 'NotFound', message: 'PPT不存在' });
    }

    return { ppt };
  });

  // GET /api/v1/ppts/:id/stream — Server-Sent Events for slide viewing
  app.get('/:id/stream', async (request, reply) => {
    const db = getDb();
    const { id } = request.params as { id: string };

    const [ppt] = await db
      .select()
      .from(ppts)
      .where(eq(ppts.id, id))
      .limit(1);

    if (!ppt) {
      return reply.status(404).send({ error: 'NotFound', message: 'PPT不存在' });
    }

    // Return the HTML content as an inline page for WebView
    reply.header('Content-Type', 'text/html; charset=utf-8');
    return reply.send(ppt.fileUrl);
  });

  // POST /api/v1/ppts/generate — Generate a PPT for a knowledge point
  app.post('/generate', async (request, reply) => {
    const body = request.body as {
      knowledgePointId: string;
      template?: 'concept_intro' | 'worked_example' | 'topic_review' | 'error_analysis';
      title?: string;
      content?: Record<string, unknown>;
    };

    if (!body.knowledgePointId) {
      return reply.status(400).send({ error: 'ValidationError', message: '缺少知识点ID' });
    }

    const db = getDb();

    const [kp] = await db
      .select()
      .from(knowledgePoints)
      .where(eq(knowledgePoints.id, body.knowledgePointId))
      .limit(1);

    if (!kp) {
      return reply.status(404).send({ error: 'NotFound', message: '知识点不存在' });
    }

    const gradeLabel = GRADE_INFO[kp.gradeLevel as keyof typeof GRADE_INFO]?.label || kp.gradeLevel;
    const template = body.template || 'concept_intro';
    const title = body.title || `${kp.nameZh} — 教学课件`;

    let html: string;

    switch (template) {
      case 'worked_example':
        html = buildWorkedExamplePPT({
          title,
          gradeLabel,
          knowledgePointName: kp.nameZh,
          problem: (body.content?.problem as string) || `关于${kp.nameZh}的例题`,
          steps: (body.content?.steps as { title: string; content: string }[]) || [
            { title: '审题', content: '仔细阅读题目，找出已知条件和所求' },
            { title: '分析', content: '确定解题方法和所用公式' },
            { title: '计算', content: '逐步计算得出结果' },
            { title: '验证', content: '检查答案的合理性' },
          ],
          answer: (body.content?.answer as string) || '详见解题步骤',
          keyTakeaway: (body.content?.keyTakeaway as string) || '注意该题型的解题思路',
        });
        break;

      case 'topic_review':
        html = buildTopicReviewPPT({
          title,
          gradeLabel,
          knowledgePointName: kp.nameZh,
          concepts: (body.content?.concepts as { name: string; summary: string }[]) || [
            { name: kp.nameZh, summary: `复习${kp.nameZh}的核心概念` },
          ],
          keyFormulas: (body.content?.keyFormulas as string[]) || [],
        });
        break;

      case 'error_analysis':
        html = buildErrorAnalysisPPT({
          title,
          gradeLabel,
          knowledgePointName: kp.nameZh,
          commonMistakes: (body.content?.commonMistakes as { mistake: string; correction: string; explanation: string }[]) || [
            { mistake: '常见粗心错误', correction: '仔细检查', explanation: '注意审题和计算细节' },
          ],
        });
        break;

      case 'concept_intro':
      default:
        html = buildConceptIntroPPT({
          title,
          gradeLabel,
          knowledgePointName: kp.nameZh,
          definition: (body.content?.definition as string) || `${kp.nameZh}是数学中的重要概念。`,
          keyFormula: body.content?.keyFormula as string | undefined,
          examples: (body.content?.examples as { problem: string; hint?: string }[]) || [],
          tips: (body.content?.tips as string) || '理解概念是解题的基础，多练习才能熟练掌握。',
        });
        break;
    }

    // Store in DB
    const pptList = await db
      .insert(ppts)
      .values({
        knowledgePointId: body.knowledgePointId,
        title,
        description: `${gradeLabel} · ${kp.nameZh}`,
        gradeLevel: kp.gradeLevel,
        fileUrl: html,
        pageCount: (html.match(/<section>/g) || []).length,
        slideStructure: [],
        source: 'curated',
        reviewed: true,
      })
      .returning();

    const saved = pptList[0];
    if (!saved) {
      return reply.status(500).send({ error: 'InternalError', message: 'PPT创建失败' });
    }

    return reply.status(201).send({
      ppt: {
        id: saved.id,
        title: saved.title,
        gradeLevel: saved.gradeLevel,
        pageCount: saved.pageCount,
        streamUrl: `/api/v1/ppts/${saved.id}/stream`,
      },
    });
  });
}
