export const GRADE_LEVELS = [
  '1', '2', '3', '4', '5', '6',
  '7', '8', '9',
  '10', '11', '12',
] as const;

export type GradeLevel = (typeof GRADE_LEVELS)[number];

export const SEMESTERS = ['上', '下'] as const;
export type Semester = (typeof SEMESTERS)[number];

export interface GradeInfo {
  label: string;
  stage: 'primary' | 'middle' | 'high';
  semester: Semester;
}

export const GRADE_INFO: Record<GradeLevel, { label: string; stage: 'primary' | 'middle' | 'high' }> = {
  '1':  { label: '一年级', stage: 'primary' },
  '2':  { label: '二年级', stage: 'primary' },
  '3':  { label: '三年级', stage: 'primary' },
  '4':  { label: '四年级', stage: 'primary' },
  '5':  { label: '五年级', stage: 'primary' },
  '6':  { label: '六年级', stage: 'primary' },
  '7':  { label: '初一',   stage: 'middle' },
  '8':  { label: '初二',   stage: 'middle' },
  '9':  { label: '初三',   stage: 'middle' },
  '10': { label: '高一',   stage: 'high' },
  '11': { label: '高二',   stage: 'high' },
  '12': { label: '高三',   stage: 'high' },
};

export const GRADE_STAGES = {
  primary: ['1', '2', '3', '4', '5', '6'] as GradeLevel[],
  middle: ['7', '8', '9'] as GradeLevel[],
  high: ['10', '11', '12'] as GradeLevel[],
};
