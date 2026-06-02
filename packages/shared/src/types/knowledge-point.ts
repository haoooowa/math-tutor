import type { GradeLevel, Semester } from '../constants/grades.js';

export type MathCategory =
  | 'number_and_algebra'
  | 'geometry'
  | 'statistics_probability'
  | 'comprehensive_practice';

export interface KnowledgePoint {
  id: string;
  code: string;
  nameZh: string;
  parentId: string | null;
  gradeLevel: GradeLevel;
  semester: Semester;
  category: MathCategory;
  sortOrder: number;
}

export interface KnowledgePointTree extends KnowledgePoint {
  children: KnowledgePointTree[];
}

export interface KnowledgePointWithStats extends KnowledgePoint {
  questionCount: number;
  averageDifficulty: number;
}
