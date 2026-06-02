import type { FastifyInstance } from 'fastify';
import { assessmentStartSchema } from '@math-tutor/shared';
import { getDb } from '../config/database.js';
import {
  assessments,
  assessmentResponses,
  assessmentResults,
  questions,
  students,
} from '../db/schema/index.js';
import { eq, and, desc } from 'drizzle-orm';
import { AdaptiveEngine } from '../services/assessment/adaptive-engine.js';
import { computeScores } from '../services/assessment/scoring.js';
import { analyzeGaps } from '../services/assessment/gap-analyzer.js';
import { generateStrategies } from '../services/assessment/recommendation.js';
import type { AssessmentState } from '../services/assessment/adaptive-engine.js';

// Constants
const MAX_QUESTIONS = 25;

// In-memory store for active assessment states
// In production, this should use Redis for persistence and scaling
const activeSessions = new Map<string, AssessmentState>();

export async function assessmentRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  // POST /api/v1/assessments — start a new assessment
  app.post('/', async (request, reply) => {
    const parsed = assessmentStartSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '测评参数校验失败',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { studentId, type, gradeLevel, knowledgePointIds, questionCount } = parsed.data;
    const db = getDb();
    const userId = request.user.sub;

    // Verify student ownership
    const [student] = await db
      .select({ id: students.id, grade: students.grade })
      .from(students)
      .where(and(eq(students.id, studentId), eq(students.userId, userId)))
      .limit(1);

    if (!student) {
      return reply.status(404).send({ error: 'NotFound', message: '学生不存在' });
    }

    const grade = gradeLevel || student.grade;

    // Look up prior theta from the most recent completed assessment
    let priorTheta: number | null = null;
    const [lastResult] = await db
      .select({
        theta: assessmentResults.rawIrtTheta,
      })
      .from(assessmentResults)
      .innerJoin(
        assessments,
        eq(assessments.id, assessmentResults.assessmentId),
      )
      .where(
        and(
          eq(assessments.studentId, studentId),
          eq(assessments.status, 'evaluated'),
        ),
      )
      .orderBy(desc(assessmentResults.generatedAt))
      .limit(1);

    if (lastResult?.theta) {
      priorTheta = Number(lastResult.theta);
    }

    // Create the assessment record
    const [assessment] = await db
      .insert(assessments)
      .values({
        studentId,
        type,
        gradeLevel: grade,
        status: 'in_progress',
        metadata: {
          topics: knowledgePointIds || [],
          questionCount: questionCount || MAX_QUESTIONS,
          knowledgePointIds: knowledgePointIds || [],
        },
      })
      .returning();

    if (!assessment) {
      return reply.status(500).send({ error: 'InternalError', message: '创建测评失败' });
    }

    // Initialize adaptive engine state
    const state = AdaptiveEngine.initState(
      priorTheta,
      knowledgePointIds || [],
      grade,
    );
    activeSessions.set(assessment.id, state);

    return reply.status(201).send({
      assessment: {
        id: assessment.id,
        status: 'in_progress',
        gradeLevel: grade,
      },
    });
  });

  // GET /api/v1/assessments/:id/next-question — get the next adaptive question
  app.get('/:id/next-question', async (request, reply) => {
    const { id } = request.params as { id: string };
    const db = getDb();

    // Verify assessment exists and belongs to user
    const [assessment] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.id, id))
      .limit(1);

    if (!assessment) {
      return reply.status(404).send({ error: 'NotFound', message: '测评不存在' });
    }

    if (assessment.status !== 'in_progress') {
      return reply.status(400).send({ error: 'InvalidState', message: '测评已结束' });
    }

    // Get or init state
    let state = activeSessions.get(id);
    if (!state) {
      // Reconstruct state from existing responses
      state = await reconstructState(id, assessment.gradeLevel);
      activeSessions.set(id, state);
    }

    // Check if should stop
    const { stop } = AdaptiveEngine.shouldStop(state);
    if (stop) {
      return { done: true, message: '已达到测评精度，可以提交' };
    }

    // Select next question
    const nextItem = await AdaptiveEngine.selectNextQuestion(state);
    if (!nextItem) {
      return { done: true, message: '暂无更多合适的题目' };
    }

    // Fetch full question
    const [question] = await db
      .select({
        id: questions.id,
        type: questions.type,
        stem: questions.stem,
        options: questions.options,
        stemImageUrls: questions.stemImageUrls,
        difficultyLabel: questions.difficultyLabel,
      })
      .from(questions)
      .where(eq(questions.id, nextItem.id))
      .limit(1);

    if (!question) {
      return reply.status(500).send({ error: 'InternalError', message: '题目获取失败' });
    }

    return {
      question: {
        ...question,
        questionNumber: state.responses.length + 1,
        totalEstimate: 25,
      },
      progress: {
        answered: state.responses.length,
        currentTheta: state.theta.toFixed(2),
      },
    };
  });

  // POST /api/v1/assessments/:id/responses — submit an answer
  app.post('/:id/responses', async (request, reply) => {
    const { id } = request.params as { id: string };
    const { questionId, studentAnswer, timeSpentSeconds } =
      request.body as {
        questionId: string;
        studentAnswer: string;
        timeSpentSeconds?: number;
      };

    if (!questionId || studentAnswer === undefined) {
      return reply.status(400).send({ error: 'ValidationError', message: '缺少必填参数' });
    }

    const db = getDb();

    // Verify assessment
    const [assessment] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.id, id))
      .limit(1);

    if (!assessment || assessment.status !== 'in_progress') {
      return reply.status(400).send({ error: 'InvalidState', message: '测评状态无效' });
    }

    // Get adaptive state
    const state = activeSessions.get(id);
    if (!state) {
      return reply.status(500).send({ error: 'InternalError', message: '测评会话丢失' });
    }

    // Get the question to check answer
    const [question] = await db
      .select()
      .from(questions)
      .where(eq(questions.id, questionId))
      .limit(1);

    if (!question) {
      return reply.status(404).send({ error: 'NotFound', message: '题目不存在' });
    }

    // Check correctness (simple exact match for now; could be enhanced for math expressions)
    const isCorrect = normalizeAnswer(studentAnswer) === normalizeAnswer(question.answer);

    // Update adaptive estimate
    AdaptiveEngine.updateEstimate(state, {
      id: question.id,
      difficulty: Number(question.difficulty),
      discrimination: Number(question.discrimination),
      guessing: Number(question.guessing),
    }, isCorrect);

    // Track per-topic result
    AdaptiveEngine.recordTopicResult(state, question.knowledgePointId, isCorrect);

    // Save response to database
    await db.insert(assessmentResponses).values({
      assessmentId: id,
      questionId,
      studentAnswer,
      isCorrect,
      timeSpentSeconds: timeSpentSeconds || 0,
      attemptNumber: 1,
    });

    // Check stopping conditions
    const { stop, reason } = AdaptiveEngine.shouldStop(state);

    return {
      correct: isCorrect,
      feedback: isCorrect ? '回答正确！' : '继续加油！',
      done: stop,
      stopReason: stop ? reason : undefined,
      progress: {
        answered: state.responses.length,
        correct: state.responses.filter((r: { correct: boolean }) => r.correct).length,
      },
    };
  });

  // POST /api/v1/assessments/:id/complete — finalize and score
  app.post('/:id/complete', async (request, reply) => {
    const { id } = request.params as { id: string };
    const db = getDb();

    const [assessment] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.id, id))
      .limit(1);

    if (!assessment) {
      return reply.status(404).send({ error: 'NotFound', message: '测评不存在' });
    }

    if (assessment.status !== 'in_progress') {
      return reply.status(400).send({ error: 'InvalidState', message: '测评已经完成' });
    }

    const state = activeSessions.get(id);
    if (!state) {
      return reply.status(500).send({ error: 'InternalError', message: '测评会话丢失' });
    }

    // Score
    const scores = computeScores(state);

    // Analyze gaps
    const gaps = await analyzeGaps(scores.topicScores);

    // Generate strategies
    const strategies = generateStrategies(gaps);

    // Save result
    const [result] = await db
      .insert(assessmentResults)
      .values({
        assessmentId: id,
        overallScore: String(scores.overallScore),
        topicScores: scores.topicScores,
        knowledgeGaps: gaps,
        recommendedStrategies: strategies,
        rawIrtTheta: String(scores.theta),
      })
      .returning();

    // Mark assessment as evaluated
    await db
      .update(assessments)
      .set({
        status: 'evaluated',
        completedAt: new Date(),
      })
      .where(eq(assessments.id, id));

    // Clean up in-memory state
    activeSessions.delete(id);

    return reply.status(201).send({
      result: {
        id: result?.id,
        overallScore: scores.overallScore,
        theta: scores.theta,
        questionsAnswered: scores.questionsAnswered,
        correctCount: scores.correctCount,
        knowledgeGaps: gaps,
        recommendedStrategies: strategies,
      },
    });
  });

  // GET /api/v1/assessments/:id/result — get assessment result
  app.get('/:id/result', async (request, reply) => {
    const { id } = request.params as { id: string };
    const db = getDb();

    const [result] = await db
      .select()
      .from(assessmentResults)
      .where(eq(assessmentResults.assessmentId, id))
      .limit(1);

    if (!result) {
      return reply.status(404).send({ error: 'NotFound', message: '测评结果不存在' });
    }

    return { result };
  });

  // GET /api/v1/assessments/:id — get assessment details
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const db = getDb();

    const [assessment] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.id, id))
      .limit(1);

    if (!assessment) {
      return reply.status(404).send({ error: 'NotFound', message: '测评不存在' });
    }

    // Get responses
    const responses = await db
      .select()
      .from(assessmentResponses)
      .where(eq(assessmentResponses.assessmentId, id));

    return { assessment, responses };
  });
}

// Helper: normalize answer for comparison
function normalizeAnswer(answer: string): string {
  return answer
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();
}

// Helper: reconstruct state from existing responses (for session recovery)
async function reconstructState(
  assessmentId: string,
  gradeLevel: string,
): Promise<AssessmentState> {
  const db = getDb();

  const responses = await db
    .select()
    .from(assessmentResponses)
    .where(eq(assessmentResponses.assessmentId, assessmentId));

  // Get the assessment metadata for knowledge point info
  const [assessment] = await db
    .select({ metadata: assessments.metadata })
    .from(assessments)
    .where(eq(assessments.id, assessmentId))
    .limit(1);

  const metadata = assessment?.metadata as {
    knowledgePointIds?: string[];
  } | null;

  const state = AdaptiveEngine.initState(
    null,
    metadata?.knowledgePointIds || [],
    gradeLevel,
  );

  // Replay responses to rebuild state
  for (const resp of responses) {
    const [q] = await db
      .select({
        id: questions.id,
        difficulty: questions.difficulty,
        discrimination: questions.discrimination,
        guessing: questions.guessing,
        knowledgePointId: questions.knowledgePointId,
      })
      .from(questions)
      .where(eq(questions.id, resp.questionId))
      .limit(1);

    if (q) {
      AdaptiveEngine.updateEstimate(state, {
        id: q.id,
        difficulty: Number(q.difficulty),
        discrimination: Number(q.discrimination),
        guessing: Number(q.guessing),
      }, resp.isCorrect ?? false);

      AdaptiveEngine.recordTopicResult(
        state,
        q.knowledgePointId,
        resp.isCorrect ?? false,
      );
    }
  }

  return state;
}


