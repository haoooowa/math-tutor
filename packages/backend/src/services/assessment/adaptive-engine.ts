import { getDb } from '../../config/database.js';
import { questions, knowledgePoints } from '../../db/schema/index.js';
import { eq, and, gte, lte, ne, inArray, sql } from 'drizzle-orm';

// IRT constants
const THETA_MIN = -4.0;
const THETA_MAX = 4.0;
const THETA_STEP = 0.1;
const MAX_QUESTIONS = 25;
const MIN_QUESTIONS = 10;
const SE_THRESHOLD = 0.3; // Standard error below which we stop
const STABILITY_THRESHOLD = 0.01; // Theta change below which we consider stable
const STABILITY_COUNT = 3; // Consecutive stable changes to stop

interface QuestionInfo {
  id: string;
  difficulty: number;
  discrimination: number;
  guessing: number;
}

export interface AssessmentState {
  theta: number;           // Current ability estimate
  thetaHistory: number[];  // Track recent theta values for stability check
  standardError: number;
  administeredQuestions: string[];  // IDs of already-asked questions
  responses: { questionId: string; correct: boolean }[];
  topicCorrect: Record<string, { correct: number; total: number }>; // Per-topic tracking
  knowledgePointIds: string[]; // Target knowledge points for this assessment
  gradeLevel: string;
}

/**
 * Computerized Adaptive Testing Engine using 3-parameter IRT model
 * with Bayesian EAP (Expected A Posteriori) ability estimation.
 */
export class AdaptiveEngine {
  /**
   * Initialize a new assessment with prior ability estimate.
   * First-time students start at theta = 0 (grade-level average).
   * Returning students start at their last known theta.
   */
  static initState(
    priorTheta: number | null,
    knowledgePointIds: string[],
    gradeLevel: string,
  ): AssessmentState {
    return {
      theta: priorTheta ?? 0.0,
      thetaHistory: [],
      standardError: 2.0, // High initial uncertainty
      administeredQuestions: [],
      responses: [],
      topicCorrect: {},
      knowledgePointIds,
      gradeLevel,
    };
  }

  /**
   * Select the next question: maximize Fisher information at current theta.
   * Constrains to the assessment's knowledge points and un-administered questions.
   */
  static async selectNextQuestion(state: AssessmentState): Promise<QuestionInfo | null> {
    const db = getDb();

    // Build where conditions
    const conditions: ReturnType<typeof eq>[] = [];

    if (state.knowledgePointIds.length > 0) {
      conditions.push(inArray(questions.knowledgePointId, state.knowledgePointIds));
    } else {
      // Fallback: questions for this grade level via knowledge point join
      conditions.push(
        sql`${questions.knowledgePointId} IN (
          SELECT id FROM knowledge_points WHERE grade_level = ${state.gradeLevel}
        )`,
      );
    }

    // Exclude already-administered questions
    if (state.administeredQuestions.length > 0) {
      for (const qid of state.administeredQuestions) {
        conditions.push(ne(questions.id, qid));
      }
    }

    // Only reviewed questions
    conditions.push(eq(questions.reviewed, true));

    // Find questions closest to current theta
    // We fetch a range around theta (±1.5) sorted by proximity
    const candidates = await db
      .select({
        id: questions.id,
        difficulty: questions.difficulty,
        discrimination: questions.discrimination,
        guessing: questions.guessing,
        knowledgePointId: questions.knowledgePointId,
      })
      .from(questions)
      .where(and(...conditions))
      .orderBy(
        sql`ABS(${questions.difficulty} - ${state.theta.toFixed(4)}::numeric)`,
      )
      .limit(20);

    if (candidates.length === 0) {
      return null; // No more questions available
    }

    // For the first 3 questions, pick at varying difficulty to establish the theta range
    if (state.administeredQuestions.length < 3) {
      // Mix: one easy (below theta), one near theta, one hard (above theta)
      const easyCandidates = candidates.filter((q) => Number(q.difficulty) < state.theta);
      const nearCandidates = candidates.filter(
        (q) => Math.abs(Number(q.difficulty) - state.theta) < 0.5,
      );
      const hardCandidates = candidates.filter((q) => Number(q.difficulty) > state.theta);

      let selected: (typeof candidates)[number] | undefined;

      if (state.administeredQuestions.length === 0 && easyCandidates.length > 0) {
        selected = easyCandidates[0];
      } else if (state.administeredQuestions.length === 1 && nearCandidates.length > 0) {
        selected = nearCandidates[0];
      } else if (state.administeredQuestions.length === 2 && hardCandidates.length > 0) {
        selected = hardCandidates[0];
      } else {
        selected = candidates[0];
      }

      if (selected) {
        return {
          id: selected.id,
          difficulty: Number(selected.difficulty),
          discrimination: Number(selected.discrimination),
          guessing: Number(selected.guessing),
        };
      }
    }

    // After warm-up, select the question that maximizes Fisher information at current theta
    let bestItem: (typeof candidates)[number] | undefined;
    let bestInfo = -Infinity;

    for (const item of candidates) {
      const a = Number(item.discrimination);
      const b = Number(item.difficulty);
      const c = Number(item.guessing);

      const info = AdaptiveEngine.fisherInformation(state.theta, a, b, c);
      if (info > bestInfo) {
        bestInfo = info;
        bestItem = item;
      }
    }

    if (!bestItem) {
      return null;
    }

    return {
      id: bestItem.id,
      difficulty: Number(bestItem.difficulty),
      discrimination: Number(bestItem.discrimination),
      guessing: Number(bestItem.guessing),
    };
  }

  /**
   * Compute Fisher information for a 3PL IRT model at a given theta.
   * I(θ) = a² · [P(θ) - c]² / [(1 - c)² · P(θ) · Q(θ)]
   * where P(θ) is the probability of a correct response.
   */
  static fisherInformation(theta: number, a: number, b: number, c: number): number {
    const p = AdaptiveEngine.responseProbability(theta, a, b, c);
    const q = 1 - p;
    if (p <= c || q <= 0) return 0;

    const numerator = a * a * Math.pow(p - c, 2);
    const denominator = Math.pow(1 - c, 2) * p * q;
    return numerator / denominator;
  }

  /**
   * 3-parameter logistic IRT model: probability of correct response.
   * P(θ) = c + (1 - c) / (1 + exp(-a * (θ - b)))
   */
  static responseProbability(theta: number, a: number, b: number, c: number): number {
    const exponent = -a * (theta - b);
    // Clamp to prevent overflow
    const clamped = Math.max(Math.min(exponent, 50), -50);
    return c + (1 - c) / (1 + Math.exp(clamped));
  }

  /**
   * Update the ability estimate using EAP (Expected A Posteriori).
   * We use a discrete grid over theta with a normal prior.
   */
  static updateEstimate(
    state: AssessmentState,
    item: QuestionInfo,
    isCorrect: boolean,
  ): void {
    const grid = AdaptiveEngine.buildGrid();
    const priorMean = 0;
    const priorVar = 2.0; // Prior variance — higher = more uncertainty for new students

    // Compute posterior probability for each grid point
    const posteriors: number[] = [];
    const a = item.discrimination;
    const b = item.difficulty;
    const c = item.guessing;

    for (const theta of grid) {
      const prior = AdaptiveEngine.normalDensity(theta, priorMean, priorVar);
      const p = AdaptiveEngine.responseProbability(theta, a, b, c);
      const likelihood = isCorrect ? p : 1 - p;
      posteriors.push(prior * likelihood);
    }

    // Normalize
    const sum = posteriors.reduce((s, v) => s + v, 0);
    if (sum === 0) return;

    const normalized = posteriors.map((v) => v / sum);

    // EAP estimate = weighted mean of grid
    let eap = 0;
    for (let i = 0; i < grid.length; i++) {
      eap += grid[i]! * normalized[i]!;
    }

    // Standard error = sqrt of weighted variance
    let variance = 0;
    for (let i = 0; i < grid.length; i++) {
      variance += Math.pow(grid[i]! - eap, 2) * normalized[i]!;
    }
    const se = Math.sqrt(variance);

    // Update state
    state.thetaHistory.push(state.theta);
    state.theta = eap;
    state.standardError = se;
    state.administeredQuestions.push(item.id);
    state.responses.push({ questionId: item.id, correct: isCorrect });
  }

  /**
   * Record the knowledge point result for per-topic tracking.
   */
  static recordTopicResult(
    state: AssessmentState,
    knowledgePointId: string,
    isCorrect: boolean,
  ): void {
    if (!state.topicCorrect[knowledgePointId]) {
      state.topicCorrect[knowledgePointId] = { correct: 0, total: 0 };
    }
    state.topicCorrect[knowledgePointId]!.total += 1;
    if (isCorrect) {
      state.topicCorrect[knowledgePointId]!.correct += 1;
    }
  }

  /**
   * Check if the assessment should stop.
   */
  static shouldStop(state: AssessmentState): { stop: boolean; reason: string } {
    // Must answer minimum number of questions
    if (state.responses.length < MIN_QUESTIONS) {
      return { stop: false, reason: '' };
    }

    // Max questions reached
    if (state.responses.length >= MAX_QUESTIONS) {
      return { stop: true, reason: 'max_questions' };
    }

    // Standard error below threshold — we're precise enough
    if (state.standardError < SE_THRESHOLD) {
      return { stop: true, reason: 'precision_achieved' };
    }

    // Theta has stabilized (very small changes for consecutive items)
    if (state.thetaHistory.length >= STABILITY_COUNT) {
      const recent = state.thetaHistory.slice(-STABILITY_COUNT);
      let stable = true;
      for (let i = 1; i < recent.length; i++) {
        if (Math.abs(recent[i]! - recent[i - 1]!) > STABILITY_THRESHOLD) {
          stable = false;
          break;
        }
      }
      if (stable) {
        return { stop: true, reason: 'stabilized' };
      }
    }

    return { stop: false, reason: '' };
  }

  /**
   * Build a discrete theta grid for EAP estimation.
   */
  private static buildGrid(): number[] {
    const grid: number[] = [];
    for (let t = THETA_MIN; t <= THETA_MAX; t += THETA_STEP) {
      grid.push(Math.round(t * 100) / 100);
    }
    return grid;
  }

  /**
   * Normal (Gaussian) density function (unnormalized for proportional use).
   */
  private static normalDensity(x: number, mean: number, variance: number): number {
    return Math.exp(-Math.pow(x - mean, 2) / (2 * variance));
  }
}
