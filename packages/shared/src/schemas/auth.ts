import { z } from 'zod';
import { GRADE_LEVELS } from '../constants/grades.js';

export const phoneSchema = z.string().regex(/^1[3-9]\d{9}$/, '请输入有效的手机号码');

export const passwordSchema = z
  .string()
  .min(6, '密码至少6位')
  .max(100, '密码过长');

export const registerSchema = z.object({
  phone: phoneSchema,
  password: passwordSchema,
  displayName: z.string().min(1, '请输入昵称').max(30),
  role: z.enum(['parent', 'tutor'], { required_error: '请选择角色' }),
});

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, '请输入密码'),
});

export const studentCreateSchema = z.object({
  name: z.string().min(1, '请输入学生姓名').max(30),
  grade: z.enum(GRADE_LEVELS, { required_error: '请选择年级' }),
  school: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
});

export const studentUpdateSchema = studentCreateSchema.partial();

export type RegisterZodInput = z.infer<typeof registerSchema>;
export type LoginZodInput = z.infer<typeof loginSchema>;
export type StudentCreateZodInput = z.infer<typeof studentCreateSchema>;
export type StudentUpdateZodInput = z.infer<typeof studentUpdateSchema>;
