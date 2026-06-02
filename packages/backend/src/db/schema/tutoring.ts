import {
  pgTable, uuid, varchar, jsonb,
  timestamp, pgEnum, integer, text,
} from 'drizzle-orm/pg-core';
import { students } from './students';
import { assessmentResults } from './assessments';

export const planStatusEnum = pgEnum('plan_status', ['active', 'completed', 'paused']);
export const contentTypeEnum = pgEnum('content_type', [
  'ppt', 'question_walkthrough', 'exam_paper', 'review',
]);
export const feedbackEnum = pgEnum('student_feedback', ['easy', 'appropriate', 'difficult']);

export const tutoringPlans = pgTable('tutoring_plans', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  assessmentResultId: uuid('assessment_result_id')
    .notNull()
    .references(() => assessmentResults.id),
  planData: jsonb('plan_data').$type<{
    title: string;
    description: string;
    targetTopics: string[];
    estimatedWeeks: number;
    sessions: {
      order: number;
      title: string;
      knowledgePointId: string;
      knowledgePointName: string;
      contentType: string;
      contentRefId: string;
      estimatedMinutes: number;
      completed: boolean;
      notes?: string;
    }[];
  }>().notNull(),
  status: planStatusEnum('status').notNull().default('active'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().$onUpdate(() => new Date()),
});

export const tutoringSessions = pgTable('tutoring_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  tutoringPlanId: uuid('tutoring_plan_id')
    .references(() => tutoringPlans.id, { onDelete: 'set null' }),
  contentType: contentTypeEnum('content_type').notNull(),
  contentRefId: uuid('content_ref_id').notNull(),
  notes: text('notes'),
  studentFeedback: feedbackEnum('student_feedback'),
  durationMinutes: integer('duration_minutes').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
