import type { FastifyInstance } from 'fastify';
import { getDb } from '../config/database.js';
import { examPapers, questions, knowledgePoints } from '../db/schema/index.js';
import { eq, and, sql, desc, inArray } from 'drizzle-orm';
import { GRADE_INFO } from '@math-tutor/shared';

interface PaperConfig {
  title: string;
  gradeLevel: string;
  type: string;
  sections: {
    title: string;
    questionType: string;
    count: number;
    scorePerQuestion: number;
    difficultyLabel?: string;
    knowledgePointIds?: string[];
  }[];
}

export async function examPaperRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // GET /api/v1/exam-papers — list papers
  app.get('/', async (request) => {
    const db = getDb();
    const { grade, type, page, limit } = request.query as {
      grade?: string;
      type?: string;
      page?: string;
      limit?: string;
    };

    const conditions: ReturnType<typeof eq>[] = [];
    if (grade) conditions.push(eq(examPapers.gradeLevel, grade as typeof examPapers.gradeLevel.enumValues[number]));
    if (type) conditions.push(eq(examPapers.type, type as typeof examPapers.type.enumValues[number]));

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(examPapers)
      .where(where);

    const total = Number(totalResult?.count ?? 0);
    const p = Math.max(1, parseInt(page || '1'));
    const l = Math.min(50, Math.max(1, parseInt(limit || '20')));
    const offset = (p - 1) * l;

    const rows = await db
      .select()
      .from(examPapers)
      .where(where)
      .orderBy(desc(examPapers.createdAt))
      .limit(l)
      .offset(offset);

    return {
      data: rows,
      total,
      page: p,
      limit: l,
      totalPages: Math.ceil(total / l),
    };
  });

  // GET /api/v1/exam-papers/:id — full exam paper with questions
  app.get('/:id', async (request, reply) => {
    const db = getDb();
    const { id } = request.params as { id: string };

    const [paper] = await db
      .select()
      .from(examPapers)
      .where(eq(examPapers.id, id))
      .limit(1);

    if (!paper) {
      return reply.status(404).send({ error: 'NotFound', message: '试卷不存在' });
    }

    const questionIds = paper.paperStructure.flatMap((s) => s.questionIds);
    const paperQuestions = questionIds.length > 0
      ? await db
          .select({
            id: questions.id,
            type: questions.type,
            stem: questions.stem,
            options: questions.options,
            answer: questions.answer,
            solutionSteps: questions.solutionSteps,
            difficultyLabel: questions.difficultyLabel,
            knowledgePointCode: knowledgePoints.code,
            knowledgePointName: knowledgePoints.nameZh,
          })
          .from(questions)
          .leftJoin(knowledgePoints, eq(questions.knowledgePointId, knowledgePoints.id))
          .where(inArray(questions.id, questionIds))
      : [];

    const questionMap = new Map(paperQuestions.map((q) => [q.id, q]));
    const sectionsWithQuestions = paper.paperStructure.map((section) => ({
      ...section,
      questions: section.questionIds.map((qid) => questionMap.get(qid)).filter(Boolean),
    }));

    return {
      paper: {
        ...paper,
        paperStructure: sectionsWithQuestions,
      },
    };
  });

  // POST /api/v1/exam-papers/assemble — assemble a paper from question bank
  app.post('/assemble', async (request, reply) => {
    const config = request.body as PaperConfig;
    if (!config.title || !config.gradeLevel || !config.sections) {
      return reply.status(400).send({ error: 'ValidationError', message: '缺少必填参数' });
    }

    const db = getDb();
    const allQuestionIds: string[] = [];
    const sections: { section: string; title: string; questionIds: string[]; score: number }[] = [];

    for (let i = 0; i < config.sections.length; i++) {
      const sec = config.sections[i];
      if (!sec) continue;

      const conditions: ReturnType<typeof eq>[] = [];
      conditions.push(eq(questions.type, sec.questionType as typeof questions.type.enumValues[number]));
      conditions.push(eq(questions.reviewed, true));

      if (sec.difficultyLabel) {
        conditions.push(eq(questions.difficultyLabel, sec.difficultyLabel as typeof questions.difficultyLabel.enumValues[number]));
      }

      conditions.push(
        sql`${questions.knowledgePointId} IN (
          SELECT id FROM knowledge_points WHERE grade_level = ${config.gradeLevel}
        )`,
      );

      const pool = await db
        .select({ id: questions.id })
        .from(questions)
        .where(and(...conditions))
        .orderBy(sql`RANDOM()`)
        .limit(sec.count);

      const ids = pool.map((q) => q.id);
      allQuestionIds.push(...ids);
      sections.push({
        section: String(i + 1),
        title: sec.title,
        questionIds: ids,
        score: sec.count * sec.scorePerQuestion,
      });
    }

    const totalScore = sections.reduce((s, sec) => s + sec.score, 0);

    const [paper] = await db
      .insert(examPapers)
      .values({
        title: config.title,
        gradeLevel: config.gradeLevel as typeof examPapers.gradeLevel.enumValues[number],
        type: config.type as typeof examPapers.type.enumValues[number],
        totalScore,
        durationMinutes: Math.round(totalScore * 1.2),
        paperStructure: sections,
        region: null,
        year: null,
      })
      .returning();

    if (!paper) {
      return reply.status(500).send({ error: 'InternalError', message: '试卷创建失败' });
    }

    return reply.status(201).send({ paper });
  });

  // POST /api/v1/exam-papers/:id/submit — grade a completed exam
  app.post('/:id/submit', async (request, reply) => {
    const { id } = request.params as { id: string };
    const { answers } = request.body as {
      answers: { questionId: string; studentAnswer: string }[];
    };

    if (!answers || !Array.isArray(answers)) {
      return reply.status(400).send({ error: 'ValidationError', message: '请提交答案' });
    }

    const db = getDb();

    const [paper] = await db
      .select()
      .from(examPapers)
      .where(eq(examPapers.id, id))
      .limit(1);

    if (!paper) {
      return reply.status(404).send({ error: 'NotFound', message: '试卷不存在' });
    }

    const allIds = paper.paperStructure.flatMap((s) => s.questionIds);
    const qs = await db
      .select({ id: questions.id, answer: questions.answer, type: questions.type })
      .from(questions)
      .where(inArray(questions.id, allIds));

    const answerMap = new Map(qs.map((q) => [q.id, q]));

    // Grade
    let totalScore = 0;
    let correctCount = 0;
    const results: { questionId: string; correct: boolean; correctAnswer: string }[] = [];

    const scorePerQuestion: Record<string, number> = {};
    for (const section of paper.paperStructure) {
      for (const qid of section.questionIds) {
        scorePerQuestion[qid] = section.score / section.questionIds.length;
      }
    }

    for (const a of answers) {
      const q = answerMap.get(a.questionId);
      const correct = q
        ? normalizeAnswer(a.studentAnswer) === normalizeAnswer(q.answer)
        : false;

      if (correct) {
        correctCount++;
        totalScore += scorePerQuestion[a.questionId] || 0;
      }

      results.push({
        questionId: a.questionId,
        correct,
        correctAnswer: q?.answer || '',
      });
    }

    return {
      result: {
        totalScore: Math.round(totalScore),
        totalQuestions: answers.length,
        correctCount,
        accuracy: answers.length > 0
          ? Math.round((correctCount / answers.length) * 100)
          : 0,
        details: results,
      },
    };
  });
}

function normalizeAnswer(a: string): string {
  return a.trim().replace(/\s+/g, '').toLowerCase();
}
