import { z } from 'zod';
import { GRADE_LEVELS } from '../constants/grades.js';

export const questionFilterSchema = z.object({
  knowledgePointId: z.string().uuid().optional(),
  difficultyMin: z.number().min(-3).max(3).optional(),
  difficultyMax: z.number().min(-3).max(3).optional(),
  type: z.enum(['single_choice', 'multi_choice', 'fill_blank', 'calculation', 'proof', 'application', 'true_false']).optional(),
  grade: z.enum(GRADE_LEVELS).optional(),
  cognitiveLevel: z.enum(['remember', 'understand', 'apply', 'analyze', 'create']).optional(),
  source: z.enum(['curated', 'ai_generated', 'exam_paper', 'textbook']).optional(),
  reviewed: z.boolean().optional(),
  search: z.string().optional(),
  page: z.number().int().min(1).optional().default(1),
  limit: z.number().int().min(1).max(100).optional().default(20),
});

export const questionGenerateSchema = z.object({
  knowledgePointId: z.string().uuid(),
  count: z.number().int().min(1).max(10).optional().default(5),
  difficultyLabel: z.enum(['basic', 'medium', 'advanced', 'challenge']).optional().default('medium'),
  types: z.array(z.enum(['single_choice', 'multi_choice', 'fill_blank', 'calculation', 'proof', 'application', 'true_false'])).optional(),
});

export type QuestionFilterInput = z.infer<typeof questionFilterSchema>;
export type QuestionGenerateInput = z.infer<typeof questionGenerateSchema>;
