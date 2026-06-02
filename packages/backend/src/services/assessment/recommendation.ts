import type { KnowledgeGap } from './gap-analyzer.js';

export interface RecommendedStrategy {
  type: 'review' | 'practice' | 'advance';
  knowledgePointId: string;
  knowledgePointName: string;
  reason: string;
  suggestedContent: {
    pptIds?: string[];
    questionIds?: string[];
    examPaperIds?: string[];
  };
}

/**
 * Generate tutoring strategy recommendations based on knowledge gaps.
 */
export function generateStrategies(gaps: KnowledgeGap[]): RecommendedStrategy[] {
  const strategies: RecommendedStrategy[] = [];

  for (const gap of gaps) {
    let strategy: RecommendedStrategy;

    if (gap.mastery < 40) {
      strategy = {
        type: 'review',
        knowledgePointId: gap.knowledgePointId,
        knowledgePointName: gap.knowledgePointName,
        reason: `${gap.knowledgePointName}掌握度仅${gap.mastery}%，需要重新学习基础知识`,
        suggestedContent: {
          pptIds: [],
          questionIds: [],
          examPaperIds: [],
        },
      };
    } else if (gap.mastery < 80) {
      strategy = {
        type: 'practice',
        knowledgePointId: gap.knowledgePointId,
        knowledgePointName: gap.knowledgePointName,
        reason: `${gap.knowledgePointName}掌握度${gap.mastery}%，需要针对性练习`,
        suggestedContent: {
          pptIds: [],
          questionIds: [],
          examPaperIds: [],
        },
      };
    } else {
      strategy = {
        type: 'advance',
        knowledgePointId: gap.knowledgePointId,
        knowledgePointName: gap.knowledgePointName,
        reason: `${gap.knowledgePointName}掌握良好（${gap.mastery}%），可以进入下一阶段`,
        suggestedContent: {
          pptIds: [],
          questionIds: [],
          examPaperIds: [],
        },
      };
    }

    strategies.push(strategy);
  }

  return strategies;
}
