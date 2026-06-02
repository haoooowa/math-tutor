import { getDb } from '../../config/database.js';
import { knowledgePoints } from '../../db/schema/index.js';
import { eq, inArray } from 'drizzle-orm';

export interface KnowledgeGap {
  knowledgePointId: string;
  knowledgePointName: string;
  code: string;
  mastery: number;       // 0-100 percentage
  priority: number;      // 1 = highest priority
  recommendedActions: string[];
}

/**
 * Analyze knowledge gaps from per-topic scores.
 * Classifies mastery levels and prioritizes remediation.
 */
export async function analyzeGaps(
  topicScores: Record<string, number>,
): Promise<KnowledgeGap[]> {
  const db = getDb();

  const topicIds = Object.keys(topicScores);
  if (topicIds.length === 0) return [];

  // Fetch knowledge point details
  const kps = await db
    .select({
      id: knowledgePoints.id,
      code: knowledgePoints.code,
      nameZh: knowledgePoints.nameZh,
      gradeLevel: knowledgePoints.gradeLevel,
    })
    .from(knowledgePoints)
    .where(inArray(knowledgePoints.id, topicIds));

  const kpMap = new Map(kps.map((kp) => [kp.id, kp]));

  const gaps: KnowledgeGap[] = [];

  for (const [id, score] of Object.entries(topicScores)) {
    const kp = kpMap.get(id);
    if (!kp) continue;

    let priority: number;
    let actions: string[];

    if (score >= 80) {
      priority = 4;
      actions = ['可进入下一阶段学习', '可做拔高题巩固'];
    } else if (score >= 60) {
      priority = 3;
      actions = ['针对性练习同类题目', '回顾相关 PPT 课件'];
    } else if (score >= 40) {
      priority = 2;
      actions = ['重新学习该知识点 PPT', '做基础练习题', '请教老师讲解'];
    } else {
      priority = 1;
      actions = ['急需重新学习基础知识', '检查前置知识掌握情况', '安排一对一辅导'];
    }

    gaps.push({
      knowledgePointId: id,
      knowledgePointName: kp.nameZh,
      code: kp.code,
      mastery: score,
      priority,
      recommendedActions: actions,
    });
  }

  // Sort by priority (1 = highest first)
  gaps.sort((a, b) => a.priority - b.priority);

  return gaps;
}
