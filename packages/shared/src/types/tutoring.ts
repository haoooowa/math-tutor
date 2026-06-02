export type TutoringPlanStatus = 'active' | 'completed' | 'paused';
export type ContentType = 'ppt' | 'question_walkthrough' | 'exam_paper' | 'review';
export type StudentFeedback = 'easy' | 'appropriate' | 'difficult';

export interface TutoringPlan {
  id: string;
  studentId: string;
  assessmentResultId: string;
  planData: TutoringPlanData;
  status: TutoringPlanStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface TutoringPlanData {
  title: string;
  description: string;
  targetTopics: string[];
  estimatedWeeks: number;
  sessions: PlannedSession[];
}

export interface PlannedSession {
  order: number;
  title: string;
  knowledgePointId: string;
  knowledgePointName: string;
  contentType: ContentType;
  contentRefId: string;
  estimatedMinutes: number;
  completed: boolean;
  notes?: string;
}

export interface TutoringSession {
  id: string;
  studentId: string;
  tutoringPlanId: string | null;
  contentType: ContentType;
  contentRefId: string;
  notes: string | null;
  studentFeedback: StudentFeedback | null;
  durationMinutes: number;
  createdAt: Date;
}
