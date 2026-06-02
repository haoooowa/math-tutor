import { getDb } from '../../config/database.js';
import { questions, knowledgePoints, ppts, examPapers, offlineSyncLog } from '../../db/schema/index.js';
import { eq, gt, inArray } from 'drizzle-orm';

interface SyncPullResult {
  questions: { updated: string[]; deleted: string[] };
  ppts: { updated: string[]; deleted: string[] };
  examPapers: { updated: string[]; deleted: string[] };
  since: string;
}

interface PushEntry {
  studentId: string;
  deviceId: string;
  action: 'completed_question' | 'completed_assessment' | 'viewed_ppt';
  payload: unknown;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any

export class SyncService {
  static async pull(since: string, grade?: string): Promise<SyncPullResult> {
    // Using any-cast for Drizzle enum type compatibility
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = getDb() as any;
    const sinceDate = new Date(since);

    const baseQuestionQuery = db
      .select({ id: questions.id })
      .from(questions)
      .where(gt(questions.updatedAt, sinceDate));

    let updatedQuestions;
    if (grade) {
      const gradeKps = db
        .select({ id: knowledgePoints.id })
        .from(knowledgePoints)
        .where(eq(knowledgePoints.gradeLevel, grade as any));
      updatedQuestions = await baseQuestionQuery.where(
        inArray(questions.knowledgePointId, gradeKps),
      );
    } else {
      updatedQuestions = await baseQuestionQuery;
    }

    const updatedPPTs = await db
      .select({ id: ppts.id })
      .from(ppts)
      .where(gt(ppts.createdAt, sinceDate));

    const updatedPapers = await db
      .select({ id: examPapers.id })
      .from(examPapers)
      .where(gt(examPapers.createdAt, sinceDate));

    return {
      questions: { updated: updatedQuestions.map((q: any) => q.id), deleted: [] },
      ppts: { updated: updatedPPTs.map((p: any) => p.id), deleted: [] },
      examPapers: { updated: updatedPapers.map((p: any) => p.id), deleted: [] },
      since: new Date().toISOString(),
    };
  }

  static async push(entries: PushEntry[]): Promise<{ synced: number }> {
    const db = getDb() as any;

    const values = entries.map((e) => ({
      studentId: e.studentId,
      deviceId: e.deviceId,
      action: e.action,
      payload: e.payload as Record<string, unknown>,
    }));

    await db.insert(offlineSyncLog).values(values);

    return { synced: entries.length };
  }

  static async getQuestionSnapshot(grade: string) {
    const db = getDb() as any;

    const kps = await db
      .select()
      .from(knowledgePoints)
      .where(eq(knowledgePoints.gradeLevel, grade as any));

    const kpIds = kps.map((kp: any) => kp.id);

    const qs = kpIds.length > 0
      ? await db
          .select()
          .from(questions)
          .where(inArray(questions.knowledgePointId, kpIds))
          .limit(800)
      : [];

    return { questions: qs, knowledgePoints: kps };
  }
}
