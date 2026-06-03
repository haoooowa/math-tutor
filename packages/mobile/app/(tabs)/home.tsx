import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useStudentStore } from '../../src/stores/student.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { api } from '../../src/services/api';
import { GRADE_INFO } from '../../src/constants/grades';

export default function HomeScreen() {
  const { students, activeStudentId, fetchStudents, setActiveStudent, getActiveStudent } = useStudentStore();
  const user = useAuthStore((s) => s.user);
  const [refreshing, setRefreshing] = useState(false);
  const [startingAssessment, setStartingAssessment] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchStudents();
    setRefreshing(false);
  };

  const startAssessment = async () => {
    if (!activeStudentId) return;
    setStartingAssessment(true);
    try {
      const response = await api.post('/assessments', {
        studentId: activeStudentId,
        type: 'diagnostic',
      });
      const assessmentId = response.data.assessment.id;
      router.push(`/assessment/${assessmentId}`);
    } catch (err: any) {
      Alert.alert('启动测评失败', err.response?.data?.message || '请稍后再试');
    } finally {
      setStartingAssessment(false);
    }
  };

  const activeStudent = getActiveStudent();

  const quickActions = [
    { label: '开始测评', icon: '📝', color: '#4A90D9', route: '/assessment' as const },
    { label: '继续学习', icon: '▶️', color: '#52C41A', route: '/tutoring' as const },
    { label: '查看题库', icon: '📚', color: '#FA8C16', route: '/question-bank' as const },
    { label: '学习报告', icon: '📊', color: '#722ED1', route: '/progress' as const },
  ];

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Greeting */}
      <View style={styles.greetingCard}>
        <Text style={styles.greetingText}>
          {user?.displayName ? `${user.displayName}，你好！` : '欢迎使用数学家教'}
        </Text>
        <Text style={styles.greetingSub}>今天也要加油学习哦 💪</Text>
      </View>

      {/* Student Switcher */}
      {students.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>当前学生</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.studentRow}>
            {students.map((student) => (
              <TouchableOpacity
                key={student.id}
                style={[
                  styles.studentChip,
                  student.id === activeStudentId && styles.studentChipActive,
                ]}
                onPress={() => setActiveStudent(student.id)}
              >
                <Text style={[
                  styles.studentChipText,
                  student.id === activeStudentId && styles.studentChipTextActive,
                ]}>
                  {student.name}
                </Text>
                <Text style={styles.studentGrade}>
                  {GRADE_INFO[student.grade as keyof typeof GRADE_INFO]?.label || student.grade}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.addStudentChip}
              onPress={() => router.push('/(tabs)/profile')}
            >
              <Text style={styles.addStudentText}>+ 添加</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>还没有添加学生</Text>
          <Text style={styles.emptySub}>添加学生后即可开始测评和辅导</Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <Text style={styles.emptyButtonText}>去添加学生</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>快速入口</Text>
        <View style={styles.actionGrid}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.label}
              style={styles.actionCard}
              onPress={() => {
                if (action.route === '/assessment') {
                  if (!activeStudentId) {
              Alert.alert('提示', '请先在"我的"中添加学生');
              return;
            }
            startAssessment();
          } else if (action.route === '/tutoring') {
            router.push('/(tabs)/tutoring' as any);
          } else {
            router.push(`/(tabs)${action.route}` as any);
                }
              }}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: action.color + '18' }]}>
                <Text style={styles.actionIcon}>{action.icon}</Text>
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Latest Assessment Summary */}
      {activeStudent?.latestAssessment && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>最近测评成绩</Text>
          <TouchableOpacity style={styles.scoreCard}>
            <View style={styles.scoreCircle}>
              <Text style={styles.scoreValue}>
                {Number(activeStudent.latestAssessment.overallScore).toFixed(0)}
              </Text>
              <Text style={styles.scoreUnit}>分</Text>
            </View>
            <View style={styles.scoreInfo}>
              <Text style={styles.scoreStudent}>{activeStudent.name}</Text>
              <Text style={styles.scoreDate}>
                {new Date(activeStudent.latestAssessment.generatedAt).toLocaleDateString('zh-CN')}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  greetingCard: {
    backgroundColor: '#4A90D9', marginHorizontal: 16, marginTop: 16,
    borderRadius: 16, padding: 24,
  },
  greetingText: { fontSize: 22, fontWeight: 'bold', color: '#FFF' },
  greetingSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  section: { marginTop: 20, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 12 },
  studentRow: { flexDirection: 'row', marginBottom: 8 },
  studentChip: {
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12,
    backgroundColor: '#FFF', marginRight: 10, minWidth: 80, alignItems: 'center',
    borderWidth: 1.5, borderColor: '#E5E5EA',
  },
  studentChipActive: { borderColor: '#4A90D9', backgroundColor: '#EBF3FC' },
  studentChipText: { fontSize: 15, fontWeight: '600', color: '#333' },
  studentChipTextActive: { color: '#4A90D9' },
  studentGrade: { fontSize: 12, color: '#8E8E93', marginTop: 2 },
  addStudentChip: {
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12,
    backgroundColor: '#F0F5FF', marginRight: 10, minWidth: 70,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D6E4FF', borderStyle: 'dashed',
  },
  addStudentText: { fontSize: 15, color: '#4A90D9', fontWeight: '600' },
  emptyCard: {
    marginHorizontal: 16, marginTop: 24, backgroundColor: '#FFF',
    borderRadius: 16, padding: 32, alignItems: 'center',
  },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: '#333' },
  emptySub: { fontSize: 14, color: '#8E8E93', marginTop: 8, textAlign: 'center' },
  emptyButton: {
    marginTop: 16, paddingHorizontal: 24, paddingVertical: 12,
    backgroundColor: '#4A90D9', borderRadius: 8,
  },
  emptyButtonText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  actionCard: {
    width: '47%', backgroundColor: '#FFF', borderRadius: 14,
    padding: 18, flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
  },
  actionIconWrap: {
    width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  actionIcon: { fontSize: 22 },
  actionLabel: { fontSize: 15, fontWeight: '600', color: '#333' },
  scoreCard: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 20,
    flexDirection: 'row', alignItems: 'center', gap: 16,
  },
  scoreCircle: {
    width: 70, height: 70, borderRadius: 35, backgroundColor: '#EBF3FC',
    justifyContent: 'center', alignItems: 'center',
  },
  scoreValue: { fontSize: 28, fontWeight: 'bold', color: '#4A90D9' },
  scoreUnit: { fontSize: 13, color: '#4A90D9' },
  scoreInfo: { flex: 1 },
  scoreStudent: { fontSize: 16, fontWeight: '600', color: '#333' },
  scoreDate: { fontSize: 13, color: '#8E8E93', marginTop: 4 },
});
