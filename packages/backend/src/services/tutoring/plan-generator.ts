import { getDb } from '../../config/database.js';
import { knowledgePoints } from '../../db/schema/index.js';
import { eq, inArray } from 'drizzle-orm';
import type { KnowledgeGap } from '../assessment/gap-analyzer.js';
import type { RecommendedStrategy } from '../assessment/recommendation.js';

export interface GeneratedPlan {
  title: string;
  description: string;
  targetTopics: string[];
  estimatedWeeks: number;
  sessions: PlannedSession[];
}

export interface PlannedSession {
  order: number;
  title: string;
  knowledgePointId: string;
  knowledgePointName: string;
  contentType: 'ppt' | 'question_walkthrough' | 'exam_paper' | 'review';
  contentRefId: string;
  estimatedMinutes: number;
  completed: boolean;
  notes?: string;
}

/**
 * Generate a tutoring plan from assessment gaps and strategies.
 * Sessions are ordered by priority: urgent gaps first, then practice, then enrichment.
 */
export async function generateTutoringPlan(params: {
  studentName: string;
  grade: string;
  gaps: KnowledgeGap[];
  strategies: RecommendedStrategy[];
}): Promise<GeneratedPlan> {
  const db = getDb();

  const gapIds = params.gaps.map((g) => g.knowledgePointId);
  if (gapIds.length === 0) {
    return {
      title: `${params.studentName}的辅导计划`,
      description: '暂无明确的知识薄弱点，建议进行全面复习或提高练习。',
      targetTopics: [],
      estimatedWeeks: 1,
      sessions: [],
    };
  }

  // Fetch knowledge point details
  const kps = await db
    .select()
    .from(knowledgePoints)
    .where(inArray(knowledgePoints.id, gapIds));

  const kpMap = new Map(kps.map((kp) => [kp.id, kp]));

  // Build sessions from prioritized gaps
  const sessions: PlannedSession[] = [];
  let order = 0;

  // Phase 1: Urgent review (mastery < 40%)
  const urgentGaps = params.gaps.filter((g) => g.mastery < 40);
  for (const gap of urgentGaps) {
    sessions.push({
      order: ++order,
      title: `重新学习：${gap.knowledgePointName}`,
      knowledgePointId: gap.knowledgePointId,
      knowledgePointName: gap.knowledgePointName,
      contentType: 'ppt',
      contentRefId: '', // Will be filled when PPT is generated
      estimatedMinutes: 30,
      completed: false,
      notes: '优先学习，打好基础',
    });
    sessions.push({
      order: ++order,
      title: `基础练习：${gap.knowledgePointName}`,
      knowledgePointId: gap.knowledgePointId,
      knowledgePointName: gap.knowledgePointName,
      contentType: 'question_walkthrough',
      contentRefId: '',
      estimatedMinutes: 20,
      completed: false,
      notes: '做基础题，巩固理解',
    });
  }

  // Phase 2: Practice (mastery 40-79%)
  const practiceGaps = params.gaps.filter((g) => g.mastery >= 40 && g.mastery < 80);
  for (const gap of practiceGaps) {
    sessions.push({
      order: ++order,
      title: `巩固练习：${gap.knowledgePointName}`,
      knowledgePointId: gap.knowledgePointId,
      knowledgePointName: gap.knowledgePointName,
      contentType: 'question_walkthrough',
      contentRefId: '',
      estimatedMinutes: 25,
      completed: false,
      notes: '中等难度题目练习',
    });
  }

  // Phase 3: Review exam (comprehensive practice)
  if (sessions.length > 0) {
    sessions.push({
      order: ++order,
      title: '阶段性综合测试',
      knowledgePointId: gapIds[0] || '',
      knowledgePointName: '综合',
      contentType: 'exam_paper',
      contentRefId: '',
      estimatedMinutes: 60,
      completed: false,
      notes: '检验学习效果',
    });
  }

  // Estimate weeks (3 sessions per week)
  const estimatedWeeks = Math.max(1, Math.ceil(sessions.length / 3));

  const topicNames = params.gaps.slice(0, 5).map((g) => g.knowledgePointName);

  return {
    title: `${params.studentName}的${params.grade}数学辅导计划`,
    description: `针对${topicNames.join('、')}等${params.gaps.length}个知识点的个性化辅导方案`,
    targetTopics: topicNames,
    estimatedWeeks,
    sessions,
  };
}
