import type { AssessmentState } from './adaptive-engine.js';

export interface ScoreResult {
  overallScore: number;       // 0-100 scale
  theta: number;              // final IRT ability estimate
  standardError: number;
  questionsAnswered: number;
  correctCount: number;
  topicScores: Record<string, number>;
}

/**
 * Compute assessment scores from the final assessment state.
 * Converts IRT theta to a 0-100 scale and computes per-topic scores.
 */
export function computeScores(state: AssessmentState): ScoreResult {
  const correctCount = state.responses.filter((r) => r.correct).length;
  const questionsAnswered = state.responses.length;

  // Convert theta (-4 to +4) to 0-100 scale
  // Linear mapping: theta=-4 → 0, theta=0 → 50, theta=4 → 100
  const overallScore = Math.round(
    Math.max(0, Math.min(100, ((state.theta + 4) / 8) * 100)),
  );

  // Per-topic scores (mastery = correct/total for each topic)
  const topicScores: Record<string, number> = {};
  for (const [topicId, record] of Object.entries(state.topicCorrect)) {
    topicScores[topicId] = Math.round((record.correct / record.total) * 100);
  }

  return {
    overallScore,
    theta: Math.round(state.theta * 10000) / 10000,
    standardError: Math.round(state.standardError * 10000) / 10000,
    questionsAnswered,
    correctCount,
    topicScores,
  };
}
