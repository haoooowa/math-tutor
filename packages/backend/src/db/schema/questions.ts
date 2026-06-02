import {
  pgTable, uuid, varchar, text, decimal, jsonb,
  boolean, timestamp, pgEnum, integer,
} from 'drizzle-orm/pg-core';
import { knowledgePoints } from './knowledge-points';

export const questionTypeEnum = pgEnum('question_type', [
  'single_choice', 'multi_choice', 'fill_blank',
  'calculation', 'proof', 'application', 'true_false',
]);

export const difficultyLabelEnum = pgEnum('difficulty_label', [
  'basic', 'medium', 'advanced', 'challenge',
]);

export const cognitiveLevelEnum = pgEnum('cognitive_level', [
  'remember', 'understand', 'apply', 'analyze', 'create',
]);

export const examFrequencyEnum = pgEnum('exam_frequency', [
  'rare', 'occasional', 'frequent', 'core',
]);

export const questionSourceEnum = pgEnum('question_source', [
  'curated', 'ai_generated', 'exam_paper', 'textbook',
]);

export const questions = pgTable('questions', {
  id: uuid('id').primaryKey().defaultRandom(),
  knowledgePointId: uuid('knowledge_point_id')
    .notNull()
    .references(() => knowledgePoints.id, { onDelete: 'restrict' }),

  // Question type and display
  type: questionTypeEnum('type').notNull(),
  stem: text('stem').notNull(),
  stemImageUrls: jsonb('stem_image_urls').$type<string[] | null>(),
  answer: text('answer').notNull(),
  options: jsonb('options').$type<{ label: string; text: string; isCorrect: boolean }[] | null>(),

  // IRT parameters
  difficulty: decimal('difficulty', { precision: 4, scale: 2 }).notNull().default('0.00'),
  discrimination: decimal('discrimination', { precision: 4, scale: 2 }).notNull().default('1.00'),
  guessing: decimal('guessing', { precision: 4, scale: 2 }).notNull().default('0.00'),

  // Practical labels for UI
  difficultyLabel: difficultyLabelEnum('difficulty_label').notNull().default('medium'),
  cognitiveLevel: cognitiveLevelEnum('cognitive_level').notNull().default('understand'),

  // Solution
  solutionSteps: jsonb('solution_steps').$type<{
    step: number;
    explanation: string;
    expression: string;
    hint?: string;
  }[] | null>(),

  // Metadata
  estimatedTimeSeconds: integer('estimated_time_seconds').notNull().default(120),
  examFrequency: examFrequencyEnum('exam_frequency').notNull().default('occasional'),
  tags: jsonb('tags').$type<string[] | null>(),
  source: questionSourceEnum('source').notNull().default('curated'),
  reviewed: boolean('reviewed').notNull().default(true),

  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().$onUpdate(() => new Date()),
});
