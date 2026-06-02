import {
  pgTable, uuid, varchar, text, jsonb, boolean, timestamp, pgEnum, integer,
} from 'drizzle-orm/pg-core';
import { knowledgePoints } from './knowledge-points';
import { gradeLevelEnum } from './students';

export const pptSourceEnum = pgEnum('ppt_source', ['curated', 'ai_generated']);

export const ppts = pgTable('ppts', {
  id: uuid('id').primaryKey().defaultRandom(),
  knowledgePointId: uuid('knowledge_point_id')
    .notNull()
    .references(() => knowledgePoints.id, { onDelete: 'restrict' }),
  title: varchar('title', { length: 300 }).notNull(),
  description: text('description'),
  gradeLevel: gradeLevelEnum('grade_level').notNull(),
  fileUrl: varchar('file_url', { length: 500 }).notNull(),
  pageCount: integer('page_count').notNull().default(1),
  slideStructure: jsonb('slide_structure').$type<{
    slide: number;
    type: string;
    contentRef: string;
  }[]>(),
  source: pptSourceEnum('source').notNull().default('curated'),
  reviewed: boolean('reviewed').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
