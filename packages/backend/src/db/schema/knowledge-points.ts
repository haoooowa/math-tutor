import { pgTable, uuid, varchar, integer, pgEnum } from 'drizzle-orm/pg-core';
import { GRADE_LEVELS, SEMESTERS } from '@math-tutor/shared';

export const gradeLevelEnum = pgEnum('kp_grade_level', GRADE_LEVELS);
export const semesterEnum = pgEnum('semester', SEMESTERS);
export const mathCategoryEnum = pgEnum('math_category', [
  'number_and_algebra',
  'geometry',
  'statistics_probability',
  'comprehensive_practice',
]);

export const knowledgePoints = pgTable('knowledge_points', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: varchar('code', { length: 20 }).notNull().unique(),
  nameZh: varchar('name_zh', { length: 200 }).notNull(),
  parentId: uuid('parent_id'),
  gradeLevel: gradeLevelEnum('grade_level').notNull(),
  semester: semesterEnum('semester').notNull(),
  category: mathCategoryEnum('category').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});
