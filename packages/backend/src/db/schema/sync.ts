import {
  pgTable, uuid, varchar, jsonb, boolean, timestamp, pgEnum,
} from 'drizzle-orm/pg-core';
import { students } from './students';

export const syncActionEnum = pgEnum('sync_action', [
  'completed_question', 'completed_assessment', 'viewed_ppt',
]);

export const offlineSyncLog = pgTable('offline_sync_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  deviceId: varchar('device_id', { length: 100 }).notNull(),
  action: syncActionEnum('action').notNull(),
  payload: jsonb('payload').notNull(),
  synced: boolean('synced').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
