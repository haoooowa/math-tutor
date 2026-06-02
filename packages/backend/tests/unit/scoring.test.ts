import { describe, it, expect } from 'vitest';
import { AdaptiveEngine } from '../../src/services/assessment/adaptive-engine.js';
import { computeScores } from '../../src/services/assessment/scoring.js';

describe('computeScores', () => {
  it('should convert theta=0 to score ~50', () => {
    const state = AdaptiveEngine.initState(0, ['kp1'], '7');
    state.responses = [
      { questionId: 'q1', correct: true },
      { questionId: 'q2', correct: false },
    ];
    state.theta = 0;

    const result = computeScores(state);
    expect(result.overallScore).toBe(50);
    expect(result.theta).toBe(0);
  });

  it('should convert theta=-4 to score 0', () => {
    const state = AdaptiveEngine.initState(-4, ['kp1'], '7');
    state.responses = [{ questionId: 'q1', correct: false }];
    state.theta = -4;

    const result = computeScores(state);
    expect(result.overallScore).toBe(0);
  });

  it('should convert theta=+4 to score 100', () => {
    const state = AdaptiveEngine.initState(4, ['kp1'], '7');
    state.responses = [{ questionId: 'q1', correct: true }];
    state.theta = 4;

    const result = computeScores(state);
    expect(result.overallScore).toBe(100);
  });

  it('should compute per-topic scores', () => {
    const state = AdaptiveEngine.initState(0, ['kpA', 'kpB'], '8');
    AdaptiveEngine.recordTopicResult(state, 'kpA', true);
    AdaptiveEngine.recordTopicResult(state, 'kpA', true);
    AdaptiveEngine.recordTopicResult(state, 'kpA', true);
    AdaptiveEngine.recordTopicResult(state, 'kpA', false); // 3/4 = 75%

    AdaptiveEngine.recordTopicResult(state, 'kpB', true);
    AdaptiveEngine.recordTopicResult(state, 'kpB', false); // 1/2 = 50%

    const result = computeScores(state);
    expect(result.topicScores['kpA']).toBe(75);
    expect(result.topicScores['kpB']).toBe(50);
  });

  it('should count correct responses correctly', () => {
    const state = AdaptiveEngine.initState(0, ['kp1'], '7');
    state.responses = [
      { questionId: 'q1', correct: true },
      { questionId: 'q2', correct: true },
      { questionId: 'q3', correct: false },
      { questionId: 'q4', correct: true },
    ];

    const result = computeScores(state);
    expect(result.correctCount).toBe(3);
    expect(result.questionsAnswered).toBe(4);
  });

  it('should handle empty responses', () => {
    const state = AdaptiveEngine.initState(0, [], '7');

    const result = computeScores(state);
    expect(result.questionsAnswered).toBe(0);
    expect(result.correctCount).toBe(0);
  });
});
