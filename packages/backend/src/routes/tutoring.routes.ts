import type { FastifyInstance } from 'fastify';
import { getDb } from '../config/database.js';
import {
  tutoringPlans,
  tutoringSessions,
  assessmentResults,
  assessments,
  students,
} from '../db/schema/index.js';
import { eq, and, desc } from 'drizzle-orm';
import { generateTutoringPlan } from '../services/tutoring/plan-generator.js';
import { getAIGateway } from '../services/ai/gateway.js';
import { solutionExplanationPrompt } from '../services/ai/prompts/tutor-prompts.js';

export async function tutoringRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // POST /api/v1/tutoring/plans/generate — generate plan from assessment result
  app.post('/plans/generate', async (request, reply) => {
    const { assessmentResultId, studentId } = request.body as {
      assessmentResultId: string;
      studentId: string;
    };

    if (!assessmentResultId || !studentId) {
      return reply.status(400).send({ error: 'ValidationError', message: '缺少必填参数' });
    }

    const db = getDb();
    const userId = request.user.sub;

    // Verify student ownership
    const [student] = await db
      .select({ id: students.id, name: students.name, grade: students.grade })
      .from(students)
      .where(and(eq(students.id, studentId), eq(students.userId, userId)))
      .limit(1);

    if (!student) {
      return reply.status(404).send({ error: 'NotFound', message: '学生不存在' });
    }

    // Get assessment result
    const [result] = await db
      .select()
      .from(assessmentResults)
      .where(eq(assessmentResults.id, assessmentResultId))
      .limit(1);

    if (!result) {
      return reply.status(404).send({ error: 'NotFound', message: '测评结果不存在' });
    }

    // Generate plan
    const plan = await generateTutoringPlan({
      studentName: student.name,
      grade: student.grade,
      gaps: result.knowledgeGaps as Parameters<typeof generateTutoringPlan>[0]['gaps'],
      strategies: result.recommendedStrategies as Parameters<typeof generateTutoringPlan>[0]['strategies'],
    });

    // Save to DB
    const [saved] = await db
      .insert(tutoringPlans)
      .values({
        studentId,
        assessmentResultId,
        planData: plan,
        status: 'active',
      })
      .returning();

    return reply.status(201).send({ plan: saved });
  });

  // GET /api/v1/tutoring/plans/:id — get plan details
  app.get('/plans/:id', async (request, reply) => {
    const db = getDb();
    const { id } = request.params as { id: string };

    const [plan] = await db
      .select()
      .from(tutoringPlans)
      .where(eq(tutoringPlans.id, id))
      .limit(1);

    if (!plan) {
      return reply.status(404).send({ error: 'NotFound', message: '辅导计划不存在' });
    }

    return { plan };
  });

  // GET /api/v1/tutoring/students/:studentId/active-plan
  app.get('/students/:studentId/active-plan', async (request, reply) => {
    const db = getDb();
    const { studentId } = request.params as { studentId: string };

    const [plan] = await db
      .select()
      .from(tutoringPlans)
      .where(
        and(
          eq(tutoringPlans.studentId, studentId),
          eq(tutoringPlans.status, 'active'),
        ),
      )
      .orderBy(desc(tutoringPlans.createdAt))
      .limit(1);

    if (!plan) {
      return reply.status(404).send({ error: 'NotFound', message: '暂无激活的辅导计划' });
    }

    return { plan };
  });

  // POST /api/v1/tutoring/sessions — record a tutoring session
  app.post('/sessions', async (request, reply) => {
    const db = getDb();
    const { studentId, tutoringPlanId, contentType, contentRefId, durationMinutes, notes, studentFeedback } =
      request.body as {
        studentId: string;
        tutoringPlanId?: string;
        contentType: string;
        contentRefId: string;
        durationMinutes: number;
        notes?: string;
        studentFeedback?: string;
      };

    const [session] = await db
      .insert(tutoringSessions)
      .values({
        studentId,
        tutoringPlanId: tutoringPlanId || null,
        contentType: contentType as 'ppt' | 'question_walkthrough' | 'exam_paper' | 'review',
        contentRefId,
        durationMinutes: durationMinutes || 0,
        notes: notes || null,
        studentFeedback: studentFeedback as 'easy' | 'appropriate' | 'difficult' | null,
      })
      .returning();

    // If part of a plan, mark that session as completed
    if (tutoringPlanId) {
      const [plan] = await db
        .select()
        .from(tutoringPlans)
        .where(eq(tutoringPlans.id, tutoringPlanId))
        .limit(1);

      if (plan?.planData) {
        const planData = plan.planData as {
          sessions: { order: number; completed: boolean }[];
        };
        const sessionData = planData.sessions.find(
          (s) => s.order === (request.body as { sessionOrder?: number }).sessionOrder,
        );
        if (sessionData) {
          sessionData.completed = true;
          await db
            .update(tutoringPlans)
            .set({ planData: planData as typeof tutoringPlans.$inferInsert.planData })
            .where(eq(tutoringPlans.id, tutoringPlanId));
        }
      }
    }

    return reply.status(201).send({ session });
  });

  // POST /api/v1/tutoring/explain — AI-powered question explanation
  app.post('/explain', async (request, reply) => {
    const { questionId } = request.body as { questionId: string };

    if (!questionId) {
      return reply.status(400).send({ error: 'ValidationError', message: '缺少题目ID' });
    }

    const db = getDb();
    const { questions, knowledgePoints } = await import('../db/schema/index.js');

    const [q] = await db
      .select({
        stem: questions.stem,
        answer: questions.answer,
        knowledgePointName: knowledgePoints.nameZh,
        gradeLevel: questions.knowledgePointId,
      })
      .from(questions)
      .leftJoin(knowledgePoints, eq(questions.knowledgePointId, knowledgePoints.id))
      .where(eq(questions.id, questionId))
      .limit(1);

    if (!q) {
      return reply.status(404).send({ error: 'NotFound', message: '题目不存在' });
    }

    const ai = getAIGateway();
    const { system, user } = solutionExplanationPrompt({
      question: q.stem,
      answer: q.answer,
      grade: q.gradeLevel,
      knowledgePoint: (q as { knowledgePointName?: string }).knowledgePointName || '未知',
    });

    const result = await ai.generate({
      systemPrompt: system,
      userPrompt: user,
      temperature: 0.5,
      maxTokens: 1500,
    });

    return {
      explanation: result.content,
      provider: result.provider,
    };
  });
}
