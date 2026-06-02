import type { GradeLevel } from '../constants/grades.js';

export type ExamPaperType = 'midterm' | 'final' | 'entrance_exam' | 'monthly' | 'practice';

export interface PaperSection {
  section: string;
  title: string;
  questionIds: string[];
  score: number;
}

export interface ExamPaper {
  id: string;
  title: string;
  gradeLevel: GradeLevel;
  type: ExamPaperType;
  year: number | null;
  region: string | null;
  totalScore: number;
  durationMinutes: number;
  paperStructure: PaperSection[];
  createdAt: Date;
}

export interface ExamPaperFilter {
  grade?: GradeLevel;
  type?: ExamPaperType;
  year?: number;
  region?: string;
  page?: number;
  limit?: number;
}
