import { create } from 'zustand';
import { api } from '../services/api';

interface Student {
  id: string;
  name: string;
  grade: string;
  school?: string | null;
  notes?: string | null;
  latestAssessment?: {
    id: string;
    overallScore: number;
    generatedAt: string;
  } | null;
}

interface StudentState {
  students: Student[];
  activeStudentId: string | null;
  isLoading: boolean;
  error: string | null;

  fetchStudents: () => Promise<void>;
  setActiveStudent: (id: string) => void;
  getActiveStudent: () => Student | undefined;
}

export const useStudentStore = create<StudentState>((set, get) => ({
  students: [],
  activeStudentId: null,
  isLoading: false,
  error: null,

  fetchStudents: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/students');
      const students = response.data.students as Student[];

      set((state) => ({
        students,
        isLoading: false,
        // Keep existing active student if still valid
        activeStudentId:
          state.activeStudentId && students.find((s) => s.id === state.activeStudentId)
            ? state.activeStudentId
            : students[0]?.id || null,
      }));
    } catch (err: any) {
      set({
        isLoading: false,
        error: err.response?.data?.message || '获取学生列表失败',
      });
    }
  },

  setActiveStudent: (id: string) => {
    set({ activeStudentId: id });
  },

  getActiveStudent: () => {
    const { students, activeStudentId } = get();
    return students.find((s) => s.id === activeStudentId);
  },
}));
