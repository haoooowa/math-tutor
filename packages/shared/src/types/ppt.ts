import type { GradeLevel } from '../constants/grades.js';

export type SlideType = 'title' | 'concept' | 'example' | 'exercise' | 'summary' | 'motivation' | 'definition' | 'properties' | 'practice' | 'error_analysis' | 'knowledge_map' | 'review';

export interface SlideInfo {
  slide: number;
  type: SlideType;
  contentRef: string;
}

export interface PPT {
  id: string;
  knowledgePointId: string;
  title: string;
  description: string;
  gradeLevel: GradeLevel;
  fileUrl: string;
  pageCount: number;
  slideStructure: SlideInfo[];
  source: 'curated' | 'ai_generated';
  reviewed: boolean;
  createdAt: Date;
}

export interface PPTFilter {
  knowledgePointId?: string;
  grade?: GradeLevel;
  source?: 'curated' | 'ai_generated';
  reviewed?: boolean;
  page?: number;
  limit?: number;
}
