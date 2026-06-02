import type { QuestionType, DifficultyLabel, CognitiveLevel, ExamFrequency, QuestionSource } from '../types/question.js';

export const QUESTION_TYPES: Record<QuestionType, string> = {
  single_choice: '单选题',
  multi_choice: '多选题',
  fill_blank: '填空题',
  calculation: '计算题',
  proof: '证明题',
  application: '应用题',
  true_false: '判断题',
};

export const DIFFICULTY_LABELS: Record<DifficultyLabel, string> = {
  basic: '基础',
  medium: '中等',
  advanced: '提高',
  challenge: '挑战',
};

export const COGNITIVE_LEVELS: Record<CognitiveLevel, string> = {
  remember: '识记',
  understand: '理解',
  apply: '应用',
  analyze: '分析',
  create: '创新',
};

export const EXAM_FREQUENCIES: Record<ExamFrequency, string> = {
  rare: '低频',
  occasional: '偶考',
  frequent: '常考',
  core: '必考',
};

export const QUESTION_SOURCES: Record<QuestionSource, string> = {
  curated: '精选',
  ai_generated: 'AI生成',
  exam_paper: '真题',
  textbook: '教材',
};

/** Map difficulty labels to approximate IRT b-parameter ranges */
export const DIFFICULTY_IRT_MAP: Record<DifficultyLabel, { bMin: number; bMax: number }> = {
  basic:     { bMin: -3.0, bMax: -0.5 },
  medium:    { bMin: -0.5, bMax:  0.5 },
  advanced:  { bMin:  0.5, bMax:  1.5 },
  challenge: { bMin:  1.5, bMax:  3.0 },
};
