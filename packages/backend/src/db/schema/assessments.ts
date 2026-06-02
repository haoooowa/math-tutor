import {
  pgTable, uuid, varchar, decimal, jsonb,
  boolean, timestamp, pgEnum, integer, text,
} from 'drizzle-orm/pg-core';
import { students, gradeLevelEnum } from './students';
import { questions } from './questions';

export const assessmentTypeEnum = pgEnum('assessment_type', [
  'diagnostic', 'chapter_check', 'unit_test',
]);

export const assessmentStatusEnum = pgEnum('assessment_status', [
  'in_progress', 'completed', 'evaluated',
]);

export const assessments = pgTable('assessments', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  type: assessmentTypeEnum('type').notNull().default('diagnostic'),
  gradeLevel: gradeLevelEnum('grade_level').notNull(),
  status: assessmentStatusEnum('status').notNull().default('in_progress'),
  startedAt: timestamp('started_at').notNull().defaultNow(),
  completedAt: timestamp('completed_at'),
  metadata: jsonb('metadata').$type<{
    topics?: string[];
    difficultyRange?: { min: number; max: number };
    knowledgePointIds?: string[];
    questionCount?: number;
  } | null>(),
});

export const assessmentResponses = pgTable('assessment_responses', {
  id: uuid('id').primaryKey().defaultRandom(),
  assessmentId: uuid('assessment_id')
    .notNull()
    .references(() => assessments.id, { onDelete: 'cascade' }),
  questionId: uuid('question_id')
    .notNull()
    .references(() => questions.id, { onDelete: 'restrict' }),
  studentAnswer: text('student_answer').notNull(),
  isCorrect: boolean('is_correct'),
  timeSpentSeconds: integer('time_spent_seconds').notNull().default(0),
  attemptNumber: integer('attempt_number').notNull().default(1),
});

export const assessmentResults = pgTable('assessment_results', {
  id: uuid('id').primaryKey().defaultRandom(),
  assessmentId: uuid('assessment_id')
    .notNull()
    .unique()
    .references(() => assessments.id, { onDelete: 'cascade' }),
  overallScore: decimal('overall_score', { precision: 5, scale: 2 }).notNull(),
  topicScores: jsonb('topic_scores').$type<Record<string, number>>().notNull(),
  knowledgeGaps: jsonb('knowledge_gaps').$type<{
    knowledgePointId: string;
    knowledgePointName: string;
    mastery: number;
    priority: number;
    recommendedActions: string[];
  }[]>().notNull(),
  recommendedStrategies: jsonb('recommended_strategies').$type<{
    type: 'review' | 'practice' | 'advance';
    knowledgePointId: string;
    knowledgePointName: string;
    reason: string;
    suggestedContent: {
      pptIds?: string[];
      questionIds?: string[];
      examPaperIds?: string[];
    };
  }[]>().notNull(),
  rawIrtTheta: decimal('raw_irt_theta', { precision: 8, scale: 6 }),
  generatedAt: timestamp('generated_at').notNull().defaultNow(),
});
