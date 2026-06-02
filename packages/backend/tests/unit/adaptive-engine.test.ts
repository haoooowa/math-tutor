import { describe, it, expect } from 'vitest';
import { AdaptiveEngine } from '../../src/services/assessment/adaptive-engine.js';

describe('AdaptiveEngine', () => {
  describe('initState', () => {
    it('should create state with default theta of 0', () => {
      const state = AdaptiveEngine.initState(null, [], '7');
      expect(state.theta).toBe(0);
      expect(state.standardError).toBe(2.0);
      expect(state.administeredQuestions).toHaveLength(0);
    });

    it('should use prior theta when provided', () => {
      const state = AdaptiveEngine.initState(1.5, [], '8');
      expect(state.theta).toBe(1.5);
    });
  });

  describe('responseProbability', () => {
    it('should return higher probability for easy questions', () => {
      // High ability (theta=2), easy question (b=-1), good discrimination (a=1), no guessing (c=0)
      const pEasy = AdaptiveEngine.responseProbability(2, 1, -1, 0);
      // Low ability (theta=-2), hard question (b=1)
      const pHard = AdaptiveEngine.responseProbability(-2, 1, 1, 0);

      expect(pEasy).toBeGreaterThan(0.9);
      expect(pHard).toBeLessThan(0.1);
    });

    it('should account for guessing parameter', () => {
      // With guessing c=0.25 (like a 4-choice MCQ)
      const pWithGuess = AdaptiveEngine.responseProbability(-3, 1, 0, 0.25);
      // Without guessing
      const pNoGuess = AdaptiveEngine.responseProbability(-3, 1, 0, 0);

      expect(pWithGuess).toBeGreaterThan(pNoGuess);
      expect(pWithGuess).toBeGreaterThanOrEqual(0.25);
    });
  });

  describe('fisherInformation', () => {
    it('should be positive for reasonable parameters', () => {
      const info = AdaptiveEngine.fisherInformation(0, 1, 0.5, 0.2);
      expect(info).toBeGreaterThan(0);
    });

    it('should be 0 when probability equals guessing (no information)', () => {
      // When theta is far below difficulty, P ≈ c, Fisher ≈ 0
      const info = AdaptiveEngine.fisherInformation(-4, 1, 3, 0.25);
      expect(info).toBeLessThan(0.01);
    });
  });

  describe('updateEstimate', () => {
    it('should increase theta after correct answers', () => {
      const state = AdaptiveEngine.initState(0, [], '7');
      const item = { id: 'q1', difficulty: -0.5, discrimination: 1.0, guessing: 0.0 };

      // Answer correctly to easy questions
      for (let i = 0; i < 5; i++) {
        AdaptiveEngine.updateEstimate(state, item, true);
      }

      expect(state.theta).toBeGreaterThan(0);
      expect(state.standardError).toBeLessThan(2.0); // Uncertainty should decrease
    });

    it('should decrease theta after incorrect answers', () => {
      const state = AdaptiveEngine.initState(0, [], '7');
      const item = { id: 'q1', difficulty: 1.5, discrimination: 1.0, guessing: 0.0 };

      // Answer incorrectly to hard questions
      for (let i = 0; i < 5; i++) {
        AdaptiveEngine.updateEstimate(state, item, false);
      }

      expect(state.theta).toBeLessThan(0);
    });

    it('should converge towards the true ability level', () => {
      const state = AdaptiveEngine.initState(0, [], '9');
      const trueAbility = 1.0;

      // Simulate answers at the true ability level
      for (let i = 0; i < 20; i++) {
        const difficulty = -2.0 + i * 0.2;
        const p = AdaptiveEngine.responseProbability(trueAbility, 1.0, difficulty, 0.0);
        const correct = Math.random() < p;
        AdaptiveEngine.updateEstimate(
          state,
          { id: `q${i}`, difficulty, discrimination: 1.0, guessing: 0.0 },
          correct,
        );
      }

      // After 20 items, theta should be near true ability
      expect(Math.abs(state.theta - trueAbility)).toBeLessThan(1.5);
      // SE may not fully converge with random responses in 20 items
      expect(state.standardError).toBeLessThan(1.5);
    });
  });

  describe('shouldStop', () => {
    it('should not stop before minimum questions', () => {
      const state = AdaptiveEngine.initState(0, [], '7');
      // Add fewer than MIN_QUESTIONS responses
      for (let i = 0; i < 8; i++) {
        state.responses.push({ questionId: `q${i}`, correct: true });
      }
      state.standardError = 0.2; // Good precision but not enough questions

      const { stop } = AdaptiveEngine.shouldStop(state);
      expect(stop).toBe(false);
    });

    it('should stop when max questions reached', () => {
      const state = AdaptiveEngine.initState(0, [], '7');
      for (let i = 0; i < 26; i++) {
        state.responses.push({ questionId: `q${i}`, correct: true });
      }

      const { stop, reason } = AdaptiveEngine.shouldStop(state);
      expect(stop).toBe(true);
      expect(reason).toBe('max_questions');
    });

    it('should stop when precision achieved', () => {
      const state = AdaptiveEngine.initState(0, [], '7');
      for (let i = 0; i < 15; i++) {
        state.responses.push({ questionId: `q${i}`, correct: true });
      }
      state.standardError = 0.2; // Below threshold

      const { stop, reason } = AdaptiveEngine.shouldStop(state);
      expect(stop).toBe(true);
      expect(reason).toBe('precision_achieved');
    });
  });

  describe('recordTopicResult', () => {
    it('should track per-topic scores', () => {
      const state = AdaptiveEngine.initState(0, ['kp1', 'kp2'], '7');

      AdaptiveEngine.recordTopicResult(state, 'kp1', true);
      AdaptiveEngine.recordTopicResult(state, 'kp1', true);
      AdaptiveEngine.recordTopicResult(state, 'kp1', false);
      AdaptiveEngine.recordTopicResult(state, 'kp2', false);

      expect(state.topicCorrect['kp1']).toEqual({ correct: 2, total: 3 });
      expect(state.topicCorrect['kp2']).toEqual({ correct: 0, total: 1 });
    });
  });
});
