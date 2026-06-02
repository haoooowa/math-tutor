import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { useStudentStore } from '../../src/stores/student.store';
import { api } from '../../src/services/api';

interface AssessmentSummary {
  id: string;
  type: string;
  gradeLevel: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  overallScore: string | null;
  evaluatedAt: string | null;
}

const TYPE_LABELS: Record<string, string> = {
  diagnostic: '诊断测评',
  chapter_check: '章节检测',
  unit_test: '单元测试',
};

export default function ProgressScreen() {
  const { activeStudentId, getActiveStudent, fetchStudents } = useStudentStore();
  const student = getActiveStudent();
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadAssessments = useCallback(async () => {
    if (!activeStudentId) return;
    setLoading(true);
    try {
      const response = await api.get(`/students/${activeStudentId}/assessment-history`);
      setAssessments(response.data.assessments || []);
    } catch {
      // Silently fail — data loads when available
    } finally {
      setLoading(false);
    }
  }, [activeStudentId]);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchStudents(), loadAssessments()]);
    setRefreshing(false);
  };

  // Compute stats
  const scoredAssessments = assessments.filter((a) => a.overallScore !== null);
  const avgScore = scoredAssessments.length > 0
    ? Math.round(scoredAssessments.reduce((s, a) => s + Number(a.overallScore), 0) / scoredAssessments.length)
    : null;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {!activeStudentId || !student ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitle}>学习情况</Text>
          <Text style={styles.emptySub}>请先选择学生并完成测评来查看学习情况</Text>
        </View>
      ) : (
        <>
          {/* Overview Card */}
          <View style={styles.overviewCard}>
            <Text style={styles.overviewTitle}>{student.name} — 学习概览</Text>
            <View style={styles.overviewRow}>
              <View style={styles.overviewItem}>
                <Text style={styles.overviewValue}>{assessments.length}</Text>
                <Text style={styles.overviewLabel}>完成测评</Text>
              </View>
              <View style={styles.overviewItem}>
                <Text style={[styles.overviewValue, avgScore !== null && avgScore >= 80 && { color: '#52C41A' }, avgScore !== null && avgScore < 60 && { color: '#FF4D4F' }]}>
                  {avgScore !== null ? avgScore : '--'}
                </Text>
                <Text style={styles.overviewLabel}>平均分</Text>
              </View>
              <View style={styles.overviewItem}>
                <Text style={styles.overviewValue}>
                  {scoredAssessments.length > 0
                    ? Math.max(...scoredAssessments.map((a) => Number(a.overviewScore)))
                    : '--'}
                </Text>
                <Text style={styles.overviewLabel}>最高分</Text>
              </View>
            </View>
          </View>

          {/* New Assessment Button */}
          <TouchableOpacity
            style={styles.startButton}
            onPress={async () => {
              try {
                const response = await api.post('/assessments', {
                  studentId: activeStudentId,
                  type: 'diagnostic',
                });
                router.push(`/assessment/${response.data.assessment.id}`);
              } catch (err: any) {
                // Error handled silently — button just navigates
              }
            }}
          >
            <Text style={styles.startButtonText}>📝 开始新测评</Text>
          </TouchableOpacity>

          {/* Assessment History */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>测评历史</Text>
            {loading ? (
              <ActivityIndicator style={{ marginTop: 20 }} color="#4A90D9" />
            ) : assessments.length === 0 ? (
              <View style={styles.placeholder}>
                <Text style={styles.placeholderIcon}>📋</Text>
                <Text style={styles.placeholderTitle}>暂无测评记录</Text>
                <Text style={styles.placeholderSub}>完成第一次测评后这里将显示你的进步轨迹</Text>
              </View>
            ) : (
              assessments.map((a) => (
                <TouchableOpacity
                  key={a.id}
                  style={styles.assessmentCard}
                  onPress={() => {
                    if (a.status === 'evaluated') {
                      router.push(`/assessment/${a.id}/result`);
                    }
                  }}
                >
                  <View style={styles.assessmentHeader}>
                    <Text style={styles.assessmentType}>
                      {TYPE_LABELS[a.type] || a.type}
                    </Text>
                    <Text style={[
                      styles.assessmentStatus,
                      a.status === 'evaluated' && styles.statusEvaluated,
                    ]}>
                      {a.status === 'evaluated' ? '已完成' : a.status === 'in_progress' ? '进行中' : '已完成'}
                    </Text>
                  </View>
                  <View style={styles.assessmentBody}>
                    <Text style={styles.assessmentGrade}>年级: {a.gradeLevel}</Text>
                    {a.overallScore ? (
                      <Text style={styles.assessmentScore}>
                        {Number(a.overallScore).toFixed(0)}分
                      </Text>
                    ) : a.status === 'in_progress' ? (
                      <TouchableOpacity
                        style={styles.continueButton}
                        onPress={() => router.push(`/assessment/${a.id}`)}
                      >
                        <Text style={styles.continueButtonText}>继续答题</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <Text style={styles.assessmentDate}>
                    {new Date(a.startedAt).toLocaleDateString('zh-CN')}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  emptyState: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 8 },
  emptySub: { fontSize: 14, color: '#8E8E93', textAlign: 'center', lineHeight: 20 },
  overviewCard: { backgroundColor: '#FFF', marginHorizontal: 16, marginTop: 16, borderRadius: 14, padding: 20 },
  overviewTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 16 },
  overviewRow: { flexDirection: 'row', justifyContent: 'space-around' },
  overviewItem: { alignItems: 'center' },
  overviewValue: { fontSize: 24, fontWeight: 'bold', color: '#4A90D9' },
  overviewLabel: { fontSize: 13, color: '#8E8E93', marginTop: 4 },
  startButton: {
    marginHorizontal: 16, marginTop: 16, height: 48, backgroundColor: '#4A90D9',
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  startButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  section: { marginTop: 24, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 12 },
  placeholder: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 28, alignItems: 'center',
    borderWidth: 1, borderColor: '#E5E5EA', borderStyle: 'dashed',
  },
  placeholderIcon: { fontSize: 36, marginBottom: 12 },
  placeholderTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
  placeholderSub: { fontSize: 13, color: '#8E8E93', textAlign: 'center', marginTop: 6 },
  assessmentCard: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 16, marginBottom: 10,
  },
  assessmentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  assessmentType: { fontSize: 15, fontWeight: '600', color: '#333' },
  assessmentStatus: { fontSize: 12, color: '#8E8E93', backgroundColor: '#F5F5F5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  statusEvaluated: { backgroundColor: '#F6FFED', color: '#52C41A' },
  assessmentBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  assessmentGrade: { fontSize: 13, color: '#8E8E93' },
  assessmentScore: { fontSize: 20, fontWeight: 'bold', color: '#4A90D9' },
  continueButton: { paddingHorizontal: 14, paddingVertical: 6, backgroundColor: '#EBF3FC', borderRadius: 6 },
  continueButtonText: { fontSize: 13, color: '#4A90D9', fontWeight: '600' },
  assessmentDate: { fontSize: 12, color: '#C7C7CC' },
});
