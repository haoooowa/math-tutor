export type QuestionType =
  | 'single_choice'
  | 'multi_choice'
  | 'fill_blank'
  | 'calculation'
  | 'proof'
  | 'application'
  | 'true_false';

export type DifficultyLabel = 'basic' | 'medium' | 'advanced' | 'challenge';

export type CognitiveLevel = 'remember' | 'understand' | 'apply' | 'analyze' | 'create';

export type ExamFrequency = 'rare' | 'occasional' | 'frequent' | 'core';

export type QuestionSource = 'curated' | 'ai_generated' | 'exam_paper' | 'textbook';

export interface QuestionOption {
  label: string;
  text: string;
  isCorrect: boolean;
}

export interface SolutionStep {
  step: number;
  explanation: string;
  expression: string;
  hint?: string;
}

export interface QuestionMetadata {
  knowledgePointCode: string;
  difficulty: number;
  discrimination: number;
  guessing: number;
  difficultyLabel: DifficultyLabel;
  type: QuestionType;
  cognitiveLevel: CognitiveLevel;
  estimatedTimeSeconds: number;
  examFrequency: ExamFrequency;
  commonErrors: string[];
}

export interface Question {
  id: string;
  knowledgePointId: string;
  type: QuestionType;
  difficulty: number;
  discrimination: number;
  guessing: number;
  difficultyLabel: DifficultyLabel;
  cognitiveLevel: CognitiveLevel;
  stem: string;
  stemImageUrls: string[] | null;
  answer: string;
  solutionSteps: SolutionStep[] | null;
  options: QuestionOption[] | null;
  tags: string[] | null;
  estimatedTimeSeconds: number;
  examFrequency: ExamFrequency;
  source: QuestionSource;
  reviewed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface QuestionFilter {
  knowledgePointId?: string;
  difficultyMin?: number;
  difficultyMax?: number;
  type?: QuestionType;
  cognitiveLevel?: CognitiveLevel;
  source?: QuestionSource;
  reviewed?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface QuestionListItem {
  id: string;
  type: QuestionType;
  difficultyLabel: DifficultyLabel;
  cognitiveLevel: CognitiveLevel;
  stem: string;
  knowledgePointCode: string;
  knowledgePointName: string;
  tags: string[] | null;
}
