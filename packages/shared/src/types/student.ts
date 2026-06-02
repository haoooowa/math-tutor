import type { GradeLevel } from '../constants/grades.js';

export interface Student {
  id: string;
  userId: string;
  name: string;
  grade: GradeLevel;
  school?: string | null;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentCreateInput {
  name: string;
  grade: GradeLevel;
  school?: string;
  notes?: string;
}

export interface StudentUpdateInput {
  name?: string;
  grade?: GradeLevel;
  school?: string;
  notes?: string;
}

export interface StudentWithProgress extends Student {
  latestAssessment?: {
    id: string;
    overallScore: number;
    completedAt: Date;
  };
  activePlan?: {
    id: string;
    status: string;
  };
}
