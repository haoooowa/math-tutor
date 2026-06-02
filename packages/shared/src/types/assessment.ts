import type { GradeLevel } from '../constants/grades.js';

export type AssessmentType = 'diagnostic' | 'chapter_check' | 'unit_test';
export type AssessmentStatus = 'in_progress' | 'completed' | 'evaluated';

export interface Assessment {
  id: string;
  studentId: string;
  type: AssessmentType;
  gradeLevel: GradeLevel;
  status: AssessmentStatus;
  startedAt: Date;
  completedAt: Date | null;
  metadata: AssessmentMetadata | null;
}

export interface AssessmentMetadata {
  topics?: string[];
  difficultyRange?: { min: number; max: number };
  knowledgePointIds?: string[];
  questionCount?: number;
}

export interface AssessmentResponse {
  id: string;
  assessmentId: string;
  questionId: string;
  studentAnswer: string;
  isCorrect: boolean | null;
  timeSpentSeconds: number;
  attemptNumber: number;
}

export interface AssessmentResult {
  id: string;
  assessmentId: string;
  overallScore: number;
  topicScores: Record<string, number>;
  knowledgeGaps: KnowledgeGap[];
  recommendedStrategies: RecommendedStrategy[];
  rawIrtTheta: number | null;
  generatedAt: Date;
}

export interface KnowledgeGap {
  knowledgePointId: string;
  knowledgePointName: string;
  mastery: number;
  priority: number;
  recommendedActions: string[];
}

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

export interface AssessmentStartInput {
  studentId: string;
  type: AssessmentType;
  gradeLevel?: GradeLevel;
  knowledgePointIds?: string[];
  questionCount?: number;
}
