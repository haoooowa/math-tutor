import { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { api } from '../../src/services/api';
import { DIFFICULTY_LABELS, QUESTION_TYPES } from '../../src/constants/question-types';

interface AssessmentInfo {
  assessment: { id: string; status: string; gradeLevel: string };
}

interface QuestionData {
  question: {
    id: string;
    type: string;
    stem: string;
    options: { label: string; text: string; isCorrect: boolean }[] | null;
    stemImageUrls: string[] | null;
    difficultyLabel: string;
    questionNumber: number;
    totalEstimate: number;
  };
  progress: { answered: number; currentTheta: string };
}

interface SubmitResult {
  correct: boolean;
  feedback: string;
  done: boolean;
  stopReason?: string;
  progress: { answered: number; correct: number };
}

export default function AssessmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [question, setQuestion] = useState<QuestionData['question'] | null>(null);
  const [progress, setProgress] = useState({ answered: 0, correct: 0 });
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const startTimeRef = useRef(Date.now());

  const getElapsedSeconds = () => Math.floor((Date.now() - startTimeRef.current) / 1000);

  // Fetch next question
  const fetchNext = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setFeedback(null);
    setSelectedAnswer('');
    try {
      const response = await api.get(`/assessments/${id}/next-question`);
      if (response.data.done) {
        Alert.alert('测评完成', response.data.message || '已达到测评精度', [
          { text: '查看结果', onPress: () => handleComplete() },
        ]);
        return;
      }
      setQuestion(response.data.question);
      startTimeRef.current = Date.now();
      setProgress((p) => ({
        answered: response.data.progress?.answered ?? p.answered,
        correct: p.correct,
      }));
    } catch (err: any) {
      Alert.alert('错误', err.response?.data?.message || '加载题目失败');
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchNext();
  }, [fetchNext]);

  // Submit answer
  const handleSubmit = async () => {
    if (!question || !selectedAnswer || submitting) return;
    setSubmitting(true);
    const elapsed = getElapsedSeconds();

    try {
      const response = await api.post(`/assessments/${id}/responses`, {
        questionId: question.id,
        studentAnswer: selectedAnswer,
        timeSpentSeconds: elapsed,
      });

      const result: SubmitResult = response.data;
      setFeedback({
        correct: result.correct,
        message: result.feedback,
      });
      setProgress(result.progress);

      // Small delay to show feedback then move on
      setTimeout(() => {
        if (result.done) {
          handleComplete();
        } else {
          fetchNext();
        }
      }, 1000);
    } catch (err: any) {
      Alert.alert('提交失败', err.response?.data?.message || '请稍后再试');
    } finally {
      setSubmitting(false);
    }
  };

  // Complete assessment
  const handleComplete = async () => {
    try {
      setLoading(true);
      const response = await api.post(`/assessments/${id}/complete`);
      setLoading(false);
      router.replace({
        pathname: `/assessment/${id}/result`,
        params: { resultData: JSON.stringify(response.data.result) },
      });
    } catch (err: any) {
      setLoading(false);
      Alert.alert('提交失败', err.response?.data?.message || '请稍后再试');
    }
  };

  // Render options
  const renderOptions = () => {
    if (!question?.options) return null;
    const isMultiChoice = question.type === 'multi_choice';

    return (
      <View style={styles.optionsContainer}>
        {question.options.map((opt) => {
          let optionStyle = styles.option;
          let optionTextStyle = styles.optionText;

          if (feedback) {
            if (opt.isCorrect) {
              optionStyle = { ...optionStyle, ...styles.optionCorrect };
              optionTextStyle = { ...optionTextStyle, ...styles.optionTextCorrect };
            } else if (opt.label === selectedAnswer && !feedback.correct) {
              optionStyle = { ...optionStyle, ...styles.optionWrong };
              optionTextStyle = { ...optionTextStyle, ...styles.optionTextWrong };
            }
          } else if (opt.label === selectedAnswer) {
            optionStyle = { ...optionStyle, ...styles.optionSelected };
            optionTextStyle = { ...optionTextStyle, ...styles.optionTextSelected };
          }

          return (
            <TouchableOpacity
              key={opt.label}
              style={optionStyle}
              onPress={() => {
                if (feedback) return;
                if (isMultiChoice) {
                  setSelectedAnswer((prev) => {
                    const selected = prev ? prev.split(',') : [];
                    const idx = selected.indexOf(opt.label);
                    if (idx >= 0) selected.splice(idx, 1);
                    else selected.push(opt.label);
                    return selected.sort().join(',');
                  });
                } else {
                  setSelectedAnswer(opt.label);
                }
              }}
              disabled={!!feedback || submitting}
            >
              <Text style={styles.optionLabel}>{opt.label}</Text>
              <Text style={optionTextStyle}>{opt.text}</Text>
            </TouchableOpacity>
          );
        })}

        {/* Free-response input for non-choice questions */}
        {!question.options && question.type !== 'single_choice' && question.type !== 'multi_choice' && (
          <View style={styles.freeResponseArea}>
            <Text style={styles.freeResponseHint}>
              请在答题区输入答案（此功能将在后续版本完善）
            </Text>
            <TouchableOpacity
              style={[styles.submitButton, (submitting || !selectedAnswer) && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={submitting || !selectedAnswer}
            >
              <Text style={styles.submitButtonText}>
                {submitting ? '提交中...' : '确认提交'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4A90D9" />
        <Text style={styles.loadingText}>加载题目中...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Progress Bar */}
      <View style={styles.progressBar}>
        <View style={styles.progressInfo}>
          <Text style={styles.progressText}>
            第 {question?.questionNumber || '?'} 题 · 已答 {progress.answered} 题
          </Text>
          <Text style={styles.correctCount}>正确 {progress.correct}</Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.min(100, (progress.answered / (question?.totalEstimate || 25)) * 100)}%` },
            ]}
          />
        </View>
      </View>

      <ScrollView style={styles.questionScroll} contentContainerStyle={styles.questionContent}>
        {/* Type & Difficulty Badge */}
        <View style={styles.badgeRow}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>
              {QUESTION_TYPES[question?.type as keyof typeof QUESTION_TYPES] || question?.type}
            </Text>
          </View>
          <View style={styles.difficultyBadge}>
            <Text style={styles.difficultyBadgeText}>
              {DIFFICULTY_LABELS[question?.difficultyLabel as keyof typeof DIFFICULTY_LABELS] || question?.difficultyLabel}
            </Text>
          </View>
        </View>

        {/* Question Stem */}
        <Text style={styles.stem}>{question?.stem}</Text>

        {/* Options or input */}
        {renderOptions()}

        {/* Feedback */}
        {feedback && (
          <View style={[styles.feedbackBar, feedback.correct ? styles.feedbackCorrect : styles.feedbackWrong]}>
            <Text style={styles.feedbackText}>
              {feedback.correct ? '✅ 回答正确！' : '❌ 回答错误'}
            </Text>
          </View>
        )}

        {/* Submit button for choice questions (single_choice has auto-submit below) */}
        {question?.type === 'single_choice' ? null : question?.options ? (
          <TouchableOpacity
            style={[styles.submitButton, (submitting || !selectedAnswer || !!feedback) && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={submitting || !selectedAnswer || !!feedback}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? '提交中...' : '确认提交'}
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Single choice auto-submit */}
        {question?.type === 'single_choice' && selectedAnswer && !feedback && !submitting && (
          <TouchableOpacity
            style={[styles.submitButton, { marginTop: 16 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={styles.submitButtonText}>确认提交</Text>
          </TouchableOpacity>
        )}

        {/* Force complete button */}
        <TouchableOpacity
          style={styles.completeButton}
          onPress={() => {
            Alert.alert('完成测评', '确定要结束当前测评吗？', [
              { text: '取消', style: 'cancel' },
              { text: '确定', onPress: handleComplete },
            ]);
          }}
        >
          <Text style={styles.completeButtonText}>结束测评</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F7FA' },
  loadingText: { fontSize: 15, color: '#8E8E93', marginTop: 12 },
  progressBar: { backgroundColor: '#FFF', padding: 16, borderBottomWidth: 1, borderBottomColor: '#E5E5EA' },
  progressInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressText: { fontSize: 14, color: '#333', fontWeight: '500' },
  correctCount: { fontSize: 14, color: '#52C41A', fontWeight: '600' },
  progressTrack: { height: 6, backgroundColor: '#F0F0F0', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#4A90D9', borderRadius: 3 },
  questionScroll: { flex: 1 },
  questionContent: { padding: 20, paddingBottom: 60 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#EBF3FC', borderRadius: 6 },
  typeBadgeText: { fontSize: 12, color: '#4A90D9', fontWeight: '500' },
  difficultyBadge: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#FFF7E6', borderRadius: 6 },
  difficultyBadgeText: { fontSize: 12, color: '#FA8C16', fontWeight: '500' },
  stem: { fontSize: 18, lineHeight: 28, color: '#333', marginBottom: 24 },
  optionsContainer: { gap: 10 },
  option: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
    backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1.5, borderColor: '#E5E5EA',
  },
  optionSelected: { borderColor: '#4A90D9', backgroundColor: '#EBF3FC' },
  optionCorrect: { borderColor: '#52C41A', backgroundColor: '#F6FFED' },
  optionWrong: { borderColor: '#FF4D4F', backgroundColor: '#FFF2F0' },
  optionLabel: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#F5F5F5',
    textAlign: 'center', lineHeight: 32, fontSize: 15, fontWeight: '700', color: '#333', marginRight: 12,
  },
  optionText: { flex: 1, fontSize: 16, color: '#333' },
  optionTextSelected: { color: '#4A90D9' },
  optionTextCorrect: { color: '#52C41A' },
  optionTextWrong: { color: '#FF4D4F' },
  submitButton: {
    marginTop: 24, height: 50, backgroundColor: '#4A90D9',
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  submitButtonDisabled: { backgroundColor: '#C8D6E5' },
  submitButtonText: { color: '#FFF', fontSize: 17, fontWeight: '600' },
  feedbackBar: { marginTop: 16, padding: 14, borderRadius: 10 },
  feedbackCorrect: { backgroundColor: '#F6FFED', borderWidth: 1, borderColor: '#B7EB8F' },
  feedbackWrong: { backgroundColor: '#FFF2F0', borderWidth: 1, borderColor: '#FFA39E' },
  feedbackText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  freeResponseArea: { marginTop: 16 },
  freeResponseHint: { fontSize: 14, color: '#8E8E93', textAlign: 'center', padding: 20 },
  completeButton: {
    marginTop: 12, height: 46, justifyContent: 'center', alignItems: 'center',
  },
  completeButtonText: { fontSize: 14, color: '#8E8E93' },
});
