import { z } from 'zod';
import { GRADE_LEVELS } from '../constants/grades.js';

export const assessmentStartSchema = z.object({
  studentId: z.string().uuid('无效的学生ID'),
  type: z.enum(['diagnostic', 'chapter_check', 'unit_test']),
  gradeLevel: z.enum(GRADE_LEVELS).optional(),
  knowledgePointIds: z.array(z.string().uuid()).optional(),
  questionCount: z.number().int().min(5).max(50).optional(),
});

export const assessmentResponseSchema = z.object({
  questionId: z.string().uuid(),
  studentAnswer: z.string(),
  timeSpentSeconds: z.number().int().min(0),
});

export const assessmentCompleteSchema = z.object({
  responses: z.array(assessmentResponseSchema).min(1),
});

export type AssessmentStartZodInput = z.infer<typeof assessmentStartSchema>;
export type AssessmentResponseZodInput = z.infer<typeof assessmentResponseSchema>;
export type AssessmentCompleteZodInput = z.infer<typeof assessmentCompleteSchema>;
