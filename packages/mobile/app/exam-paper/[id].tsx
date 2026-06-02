import { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, TextInput,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { api } from '../../src/services/api';

interface PaperSection {
  section: string;
  title: string;
  questionIds: string[];
  score: number;
  questions: PaperQuestion[];
}

interface PaperQuestion {
  id: string;
  type: string;
  stem: string;
  options: { label: string; text: string; isCorrect: boolean }[] | null;
  difficultyLabel: string;
  knowledgePointName?: string;
}

interface Paper {
  id: string;
  title: string;
  gradeLevel: string;
  type: string;
  totalScore: number;
  durationMinutes: number;
  paperStructure: PaperSection[];
}

interface GradingResult {
  totalScore: number;
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  details: { questionId: string; correct: boolean; correctAnswer: string }[];
}

export default function ExamPaperScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [gradingResult, setGradingResult] = useState<GradingResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!id) return;
    loadPaper();
  }, [id]);

  useEffect(() => {
    if (paper && !submitted) {
      setTimeLeft(paper.durationMinutes * 60);
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(timerRef.current!);
            handleSubmit();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [paper, submitted]);

  const loadPaper = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/exam-papers/${id}`);
      setPaper(response.data.paper);
    } catch {
      Alert.alert('加载失败', '试卷数据获取失败');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const setAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = useCallback(async () => {
    if (submitted || !paper) return;
    if (timerRef.current) clearInterval(timerRef.current);

    // Get all question IDs
    const allIds = paper.paperStructure.flatMap((s) => s.questionIds);
    const answerList = allIds.map((qid) => ({
      questionId: qid,
      studentAnswer: answers[qid] || '',
    }));

    setSubmitted(true);
    try {
      const response = await api.post(`/exam-papers/${id}/submit`, {
        answers: answerList,
      });
      setGradingResult(response.data.result);
    } catch {
      Alert.alert('提交失败', '请稍后再试');
    }
  }, [submitted, paper, answers, id]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  if (!paper) return null;

  return (
    <View style={styles.container}>
      {/* Timer Bar (only during active exam) */}
      {!submitted && (
        <View style={styles.timerBar}>
          <Text style={styles.timerText}>⏱ {formatTime(timeLeft)}</Text>
          <TouchableOpacity
            style={styles.submitHeaderBtn}
            onPress={() => {
              Alert.alert('提交试卷', '确定要提交吗？', [
                { text: '继续答题', style: 'cancel' },
                { text: '提交', onPress: handleSubmit },
              ]);
            }}
          >
            <Text style={styles.submitHeaderBtnText}>交卷</Text>
          </TouchableOpacity>
        </View>
      )}

      {submitted && gradingResult ? (
        /* Grading Result View */
        <ScrollView style={styles.resultScroll} contentContainerStyle={styles.resultContent}>
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>试卷批改完成</Text>
            <View style={[styles.scoreCircle, {
              borderColor: gradingResult.accuracy >= 80 ? '#52C41A' : gradingResult.accuracy >= 60 ? '#FA8C16' : '#FF4D4F',
            }]}>
              <Text style={[styles.scoreValue, {
                color: gradingResult.accuracy >= 80 ? '#52C41A' : gradingResult.accuracy >= 60 ? '#FA8C16' : '#FF4D4F',
              }]}>
                {gradingResult.totalScore}
              </Text>
              <Text style={styles.scoreUnit}>分</Text>
            </View>
            <View style={styles.resultStats}>
              <Text style={styles.resultStat}>正确率 {gradingResult.accuracy}%</Text>
              <Text style={styles.resultStat}>
                {gradingResult.correctCount}/{gradingResult.totalQuestions} 题正确
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>返回</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        /* Active Exam View */
        <ScrollView style={styles.examScroll} contentContainerStyle={styles.examContent}>
          <Text style={styles.paperTitle}>{paper.title}</Text>
          <Text style={styles.paperInfo}>满分 {paper.totalScore} 分 · {paper.durationMinutes} 分钟</Text>

          {paper.paperStructure.map((section) => (
            <View key={section.section} style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>
                {section.title}（{section.score} 分）
              </Text>
              {section.questions.map((q, qIdx) => (
                <View key={q.id} style={styles.questionCard}>
                  <Text style={styles.questionNum}>第 {section.questionIds.indexOf(q.id) + 1} 题</Text>
                  <Text style={styles.questionStem}>{q.stem}</Text>

                  {q.options ? (
                    q.options.map((opt) => (
                      <TouchableOpacity
                        key={opt.label}
                        style={[
                          styles.option,
                          answers[q.id] === opt.label && styles.optionSelected,
                        ]}
                        onPress={() => setAnswer(q.id, opt.label)}
                      >
                        <Text style={styles.optionLabel}>{opt.label}</Text>
                        <Text style={styles.optionText}>{opt.text}</Text>
                      </TouchableOpacity>
                    ))
                  ) : (
                    <TextInput
                      style={styles.answerInput}
                      placeholder="请输入答案"
                      placeholderTextColor="#C7C7CC"
                      value={answers[q.id] || ''}
                      onChangeText={(val) => setAnswer(q.id, val)}
                    />
                  )}
                </View>
              ))}
            </View>
          ))}

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.submitButton}
            onPress={() => {
              const unanswered = paper.paperStructure
                .flatMap((s) => s.questionIds)
                .filter((qid) => !answers[qid]).length;
              const msg = unanswered > 0
                ? `还有 ${unanswered} 题未作答，确定提交吗？`
                : '确定要提交试卷吗？';
              Alert.alert('提交试卷', msg, [
                { text: '继续答题', style: 'cancel' },
                { text: '提交', onPress: handleSubmit },
              ]);
            }}
          >
            <Text style={styles.submitButtonText}>提交试卷</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F7FA' },
  timerBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#4A90D9', paddingHorizontal: 16, paddingVertical: 10,
  },
  timerText: { fontSize: 18, fontWeight: '700', color: '#FFF', fontVariant: ['tabular-nums'] },
  submitHeaderBtn: { paddingHorizontal: 16, paddingVertical: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8 },
  submitHeaderBtnText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  examScroll: { flex: 1 },
  examContent: { padding: 20, paddingBottom: 60 },
  paperTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 4 },
  paperInfo: { fontSize: 14, color: '#8E8E93', marginBottom: 20 },
  sectionBlock: { marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#4A90D9', marginBottom: 12, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: '#E5E5EA' },
  questionCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, marginBottom: 12 },
  questionNum: { fontSize: 13, fontWeight: '600', color: '#4A90D9', marginBottom: 8 },
  questionStem: { fontSize: 16, lineHeight: 24, color: '#333', marginBottom: 12 },
  option: {
    flexDirection: 'row', alignItems: 'center', padding: 12,
    backgroundColor: '#FAFAFA', borderRadius: 8, marginBottom: 6,
    borderWidth: 1, borderColor: '#E5E5EA',
  },
  optionSelected: { borderColor: '#4A90D9', backgroundColor: '#EBF3FC' },
  optionLabel: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#F0F0F0', textAlign: 'center', lineHeight: 26, fontSize: 13, fontWeight: '700', color: '#333', marginRight: 10 },
  optionText: { flex: 1, fontSize: 14, color: '#333' },
  answerInput: {
    height: 44, borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 8,
    paddingHorizontal: 14, fontSize: 15, backgroundColor: '#FAFAFA',
  },
  submitButton: {
    height: 52, backgroundColor: '#4A90D9', borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', marginTop: 20,
  },
  submitButtonText: { color: '#FFF', fontSize: 18, fontWeight: '600' },
  resultScroll: { flex: 1 },
  resultContent: { padding: 20, alignItems: 'center' },
  resultCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 32, alignItems: 'center', width: '100%' },
  resultTitle: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 20 },
  scoreCircle: {
    width: 120, height: 120, borderRadius: 60, borderWidth: 4,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  scoreValue: { fontSize: 42, fontWeight: 'bold' },
  scoreUnit: { fontSize: 14, color: '#8E8E93' },
  resultStats: { gap: 4, alignItems: 'center' },
  resultStat: { fontSize: 15, color: '#666' },
  backButton: { marginTop: 24, paddingHorizontal: 40, paddingVertical: 12, backgroundColor: '#4A90D9', borderRadius: 10 },
  backButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
