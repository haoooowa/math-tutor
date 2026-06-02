import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useStudentStore } from '../../src/stores/student.store';
import { api } from '../../src/services/api';

interface PlanSession {
  order: number;
  title: string;
  knowledgePointName: string;
  contentType: 'ppt' | 'question_walkthrough' | 'exam_paper' | 'review';
  contentRefId: string;
  estimatedMinutes: number;
  completed: boolean;
  notes?: string;
}

interface PlanData {
  title: string;
  description: string;
  targetTopics: string[];
  estimatedWeeks: number;
  sessions: PlanSession[];
}

interface TutoringPlan {
  id: string;
  planData: PlanData;
  status: string;
  createdAt: string;
}

const CONTENT_ICONS: Record<string, string> = {
  ppt: '📽️',
  question_walkthrough: '📝',
  exam_paper: '📋',
  review: '🔄',
};

export default function TutoringScreen() {
  const { activeStudentId, getActiveStudent } = useStudentStore();
  const student = getActiveStudent();
  const [plan, setPlan] = useState<TutoringPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const loadPlan = useCallback(async () => {
    if (!activeStudentId) {
      setPlan(null);
      return;
    }
    setLoading(true);
    try {
      const response = await api.get(`/tutoring/students/${activeStudentId}/active-plan`);
      setPlan(response.data.plan);
    } catch {
      setPlan(null);
    } finally {
      setLoading(false);
    }
  }, [activeStudentId]);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPlan();
    setRefreshing(false);
  };

  const handleGeneratePlan = async () => {
    if (!activeStudentId || !student) return;
    setGeneratingPlan(true);
    try {
      // First get the latest assessment result
      const historyRes = await api.get(`/students/${activeStudentId}/assessment-history`);
      const assessments = historyRes.data.assessments || [];
      const latestEvaluated = assessments.find(
        (a: { status: string }) => a.status === 'evaluated',
      );

      if (!latestEvaluated) {
        Alert.alert('无法生成', '请先完成一次诊断测评');
        setGeneratingPlan(false);
        return;
      }

      // Need the assessment result ID — fetch the result
      const resultRes = await api.get(`/assessments/${latestEvaluated.id}/result`);
      const resultId = resultRes.data.result?.id;

      if (!resultId) {
        Alert.alert('错误', '测评结果数据异常');
        setGeneratingPlan(false);
        return;
      }

      const response = await api.post('/tutoring/plans/generate', {
        assessmentResultId: resultId,
        studentId: activeStudentId,
      });

      setPlan(response.data.plan);
      Alert.alert('成功', '辅导计划已生成');
    } catch (err: any) {
      Alert.alert('生成失败', err.response?.data?.message || '请稍后再试');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleSessionPress = async (session: PlanSession) => {
    if (!activeStudentId) return;

    if (session.contentType === 'ppt') {
      // Generate a PPT for this knowledge point, then navigate
      try {
        // First find the knowledge point
        const kpRes = await api.get('/curriculum/search', {
          params: { q: session.knowledgePointName, grade: student?.grade },
        });
        const kps = kpRes.data.knowledgePoints || [];
        if (kps.length > 0) {
          const genRes = await api.post('/ppts/generate', {
            knowledgePointId: kps[0].id,
            template: 'concept_intro',
            title: session.title,
            content: {
              definition: `${session.knowledgePointName}的核心知识点`,
              examples: [{ problem: '请参考题库中的相关例题' }],
              tips: '掌握基本概念后，通过练习巩固',
            },
          });
          const pptId = genRes.data.ppt?.id;
          if (pptId) {
            router.push(`/ppt/${pptId}`);
          }
        } else {
          Alert.alert('提示', '暂未找到对应知识点');
        }
      } catch (err: any) {
        Alert.alert('错误', '生成课件失败');
      }
    } else if (session.contentType === 'question_walkthrough') {
      // Navigate to question bank for this topic
      router.push('/(tabs)/question-bank');
    } else if (session.contentType === 'exam_paper') {
      // Exam paper placeholder
      Alert.alert('提示', '整卷练习功能将在下个版本开放');
    }
  };

  if (!activeStudentId || !student) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyIcon}>📖</Text>
        <Text style={styles.emptyTitle}>辅导中心</Text>
        <Text style={styles.emptySub}>请先在首页选择学生，然后完成测评来获得个性化辅导计划</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color="#4A90D9" />
      ) : !plan ? (
        /* No plan yet */
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{student.name}的辅导计划</Text>
          <View style={styles.placeholder}>
            <Text style={styles.placeholderIcon}>🎯</Text>
            <Text style={styles.placeholderTitle}>尚未生成辅导计划</Text>
            <Text style={styles.placeholderSub}>
              完成诊断测评后，系统将自动生成个性化的辅导计划
            </Text>
            <TouchableOpacity
              style={[styles.generateBtn, generatingPlan && styles.buttonDisabled]}
              onPress={handleGeneratePlan}
              disabled={generatingPlan}
            >
              <Text style={styles.generateBtnText}>
                {generatingPlan ? '生成中...' : '基于最近测评生成计划'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Active plan */
        <>
          <View style={styles.planHeader}>
            <Text style={styles.planTitle}>{plan.planData.title}</Text>
            <Text style={styles.planDesc}>{plan.planData.description}</Text>
            <View style={styles.planMeta}>
              <Text style={styles.planMetaText}>
                📚 {plan.planData.sessions.length} 节课
              </Text>
              <Text style={styles.planMetaText}>
                📅 预计 {plan.planData.estimatedWeeks} 周
              </Text>
            </View>
          </View>

          {/* Sessions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>课程安排</Text>
            {plan.planData.sessions.map((session, idx) => (
              <TouchableOpacity
                key={`${session.order}-${idx}`}
                style={[styles.sessionCard, session.completed && styles.sessionCompleted]}
                onPress={() => handleSessionPress(session)}
              >
                <View style={styles.sessionLeft}>
                  <View style={[styles.sessionOrder, session.completed && styles.sessionOrderDone]}>
                    <Text style={[styles.sessionOrderNum, session.completed && styles.sessionOrderNumDone]}>
                      {session.completed ? '✓' : session.order}
                    </Text>
                  </View>
                </View>
                <View style={styles.sessionBody}>
                  <Text style={styles.sessionTitle}>{session.title}</Text>
                  <Text style={styles.sessionKp}>
                    {CONTENT_ICONS[session.contentType]} {session.knowledgePointName}
                  </Text>
                  <Text style={styles.sessionTime}>
                    ⏱ {session.estimatedMinutes} 分钟
                  </Text>
                  {session.notes && (
                    <Text style={styles.sessionNotes}>{session.notes}</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      {/* Quick Practice */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>快速练习</Text>
        <View style={styles.practiceGrid}>
          <TouchableOpacity
            style={styles.practiceCard}
            onPress={() => {
              if (plan) {
                const pptSession = plan.planData.sessions.find(
                  (s) => s.contentType === 'ppt' && !s.completed,
                );
                if (pptSession) handleSessionPress(pptSession);
                else Alert.alert('提示', '当前计划中暂无PPT课程');
              } else {
                Alert.alert('提示', '请先生成辅导计划');
              }
            }}
          >
            <Text style={styles.practiceIcon}>📽️</Text>
            <Text style={styles.practiceLabel}>PPT 学习</Text>
            <Text style={styles.practiceDesc}>知识点讲解课件</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.practiceCard}
            onPress={() => router.push('/(tabs)/question-bank')}
          >
            <Text style={styles.practiceIcon}>📝</Text>
            <Text style={styles.practiceLabel}>试题讲解</Text>
            <Text style={styles.practiceDesc}>分步解题指导</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.practiceCard}
            onPress={() => Alert.alert('提示', '整卷练习将在后续版本开放')}
          >
            <Text style={styles.practiceIcon}>📋</Text>
            <Text style={styles.practiceLabel}>整卷练习</Text>
            <Text style={styles.practiceDesc}>模拟真实考试</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.practiceCard}
            onPress={() => router.push('/chat/tutoring')}
          >
            <Text style={styles.practiceIcon}>🤖</Text>
            <Text style={styles.practiceLabel}>AI 问答</Text>
            <Text style={styles.practiceDesc}>苏格拉底式辅导</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  emptyState: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 8 },
  emptySub: { fontSize: 14, color: '#8E8E93', textAlign: 'center', lineHeight: 20 },
  section: { marginTop: 20, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 12 },
  placeholder: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 28, alignItems: 'center',
    borderWidth: 1, borderColor: '#E5E5EA', borderStyle: 'dashed',
  },
  placeholderIcon: { fontSize: 36, marginBottom: 12 },
  placeholderTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  placeholderSub: { fontSize: 13, color: '#8E8E93', textAlign: 'center', marginTop: 6, lineHeight: 18 },
  generateBtn: {
    marginTop: 16, paddingHorizontal: 24, paddingVertical: 12,
    backgroundColor: '#4A90D9', borderRadius: 8,
  },
  generateBtnText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  buttonDisabled: { opacity: 0.6 },
  planHeader: {
    backgroundColor: '#4A90D9', marginHorizontal: 16, marginTop: 16,
    borderRadius: 16, padding: 24,
  },
  planTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFF', marginBottom: 8 },
  planDesc: { fontSize: 14, color: 'rgba(255,255,255,0.85)', lineHeight: 20 },
  planMeta: { flexDirection: 'row', gap: 16, marginTop: 14 },
  planMetaText: { fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  sessionCard: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 16,
    flexDirection: 'row', marginBottom: 8, gap: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
  },
  sessionCompleted: { opacity: 0.6, backgroundColor: '#F9FFF9' },
  sessionLeft: { justifyContent: 'flex-start', paddingTop: 2 },
  sessionOrder: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#EBF3FC',
    justifyContent: 'center', alignItems: 'center',
  },
  sessionOrderDone: { backgroundColor: '#52C41A' },
  sessionOrderNum: { fontSize: 14, fontWeight: '700', color: '#4A90D9' },
  sessionOrderNumDone: { color: '#FFF' },
  sessionBody: { flex: 1 },
  sessionTitle: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 4 },
  sessionKp: { fontSize: 13, color: '#666', marginBottom: 4 },
  sessionTime: { fontSize: 12, color: '#8E8E93' },
  sessionNotes: { fontSize: 12, color: '#FA8C16', marginTop: 4, fontStyle: 'italic' },
  practiceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  practiceCard: {
    width: '47%', backgroundColor: '#FFF', borderRadius: 14,
    padding: 18, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
  },
  practiceIcon: { fontSize: 30, marginBottom: 8 },
  practiceLabel: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 4 },
  practiceDesc: { fontSize: 12, color: '#8E8E93', textAlign: 'center' },
});
