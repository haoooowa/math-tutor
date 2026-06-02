import {
  pgTable, uuid, varchar, jsonb, timestamp, pgEnum, integer,
} from 'drizzle-orm/pg-core';
import { gradeLevelEnum } from './students';

export const examPaperTypeEnum = pgEnum('exam_paper_type', [
  'midterm', 'final', 'entrance_exam', 'monthly', 'practice',
]);

export const examPapers = pgTable('exam_papers', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 300 }).notNull(),
  gradeLevel: gradeLevelEnum('grade_level').notNull(),
  type: examPaperTypeEnum('type').notNull().default('practice'),
  year: integer('year'),
  region: varchar('region', { length: 100 }),
  totalScore: integer('total_score').notNull().default(100),
  durationMinutes: integer('duration_minutes').notNull().default(120),
  paperStructure: jsonb('paper_structure').$type<{
    section: string;
    title: string;
    questionIds: string[];
    score: number;
  }[]>().notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
