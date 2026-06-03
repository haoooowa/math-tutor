import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../../src/services/api';
import { DIFFICULTY_LABELS, QUESTION_TYPES } from '../../src/constants/question-types';

interface QuestionDetail {
  id: string;
  type: string;
  stem: string;
  options: { label: string; text: string; isCorrect: boolean }[] | null;
  answer: string;
  solutionSteps: { step: number; explanation: string; expression: string; hint?: string }[] | null;
  difficultyLabel: string;
  knowledgePointName: string;
  knowledgePointCode: string;
}

export default function QuestionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [question, setQuestion] = useState<QuestionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [revealedSteps, setRevealedSteps] = useState<number[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    loadQuestion();
  }, [id]);

  const loadQuestion = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/questions/${id}`);
      setQuestion(response.data.question);
    } catch {
      // Error handled silently
    } finally {
      setLoading(false);
    }
  };

  const revealStep = (stepNum: number) => {
    setRevealedSteps((prev) => [...prev, stepNum]);
  };

  const revealAll = () => {
    if (question?.solutionSteps) {
      setRevealedSteps(question.solutionSteps.map((s) => s.step));
    }
    setShowAnswer(true);
  };

  const getAIExplanation = async () => {
    if (!question || aiLoading) return;
    setAiLoading(true);
    try {
      const response = await api.post('/tutoring/explain', {
        questionId: question.id,
      });
      setAiExplanation(response.data.explanation);
    } catch {
      setAiExplanation('AI 讲解暂时不可用，请稍后再试。');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  if (!question) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>题目加载失败</Text>
      </View>
    );
  }

  const isChoice =
    question.type === 'single_choice' || question.type === 'multi_choice';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Badge Row */}
      <View style={styles.badgeRow}>
        <View style={styles.typeBadge}>
          <Text style={styles.typeBadgeText}>
            {QUESTION_TYPES[question.type as keyof typeof QUESTION_TYPES] || question.type}
          </Text>
        </View>
        <View style={styles.difficultyBadge}>
          <Text style={styles.difficultyBadgeText}>
            {DIFFICULTY_LABELS[question.difficultyLabel as keyof typeof DIFFICULTY_LABELS] || question.difficultyLabel}
          </Text>
        </View>
        {question.knowledgePointCode && (
          <View style={styles.kpBadge}>
            <Text style={styles.kpBadgeText}>{question.knowledgePointCode}</Text>
          </View>
        )}
      </View>

      {/* Knowledge Point */}
      {question.knowledgePointName && (
        <Text style={styles.kpName}>{question.knowledgePointName}</Text>
      )}

      {/* Stem */}
      <Text style={styles.stem}>{question.stem}</Text>

      {/* Options (show correct answer markers) */}
      {question.options && (
        <View style={styles.optionsContainer}>
          {question.options.map((opt) => (
            <View
              key={opt.label}
              style={[
                styles.option,
                showAnswer && opt.isCorrect && styles.optionCorrect,
              ]}
            >
              <Text style={styles.optionLabel}>{opt.label}</Text>
              <Text style={styles.optionText}>{opt.text}</Text>
              {showAnswer && opt.isCorrect && (
                <Text style={styles.correctMark}>✓</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Solution Steps — Progressive Reveal */}
      {question.solutionSteps && question.solutionSteps.length > 0 && (
        <View style={styles.solutionSection}>
          <Text style={styles.sectionTitle}>解题步骤</Text>
          {question.solutionSteps.map((step) => {
            const isRevealed = revealedSteps.includes(step.step);
            return (
              <TouchableOpacity
                key={step.step}
                style={[styles.stepCard, isRevealed && styles.stepCardRevealed]}
                onPress={() => revealStep(step.step)}
                disabled={isRevealed}
              >
                <View style={styles.stepHeader}>
                  <View style={[styles.stepNum, isRevealed && styles.stepNumRevealed]}>
                    <Text style={[styles.stepNumText, isRevealed && styles.stepNumTextRevealed]}>
                      {isRevealed ? '✓' : step.step}
                    </Text>
                  </View>
                  <Text style={styles.stepTitle}>
                    {isRevealed ? step.explanation : '点击展开'}
                  </Text>
                </View>
                {isRevealed && (
                  <View style={styles.stepDetail}>
                    {step.expression && (
                      <Text style={styles.stepExpression}>{step.expression}</Text>
                    )}
                    {step.hint && (
                      <Text style={styles.stepHint}>💡 {step.hint}</Text>
                    )}
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {/* Reveal All / Show Answer */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.revealAllButton} onPress={revealAll}>
              <Text style={styles.revealAllText}>全部展开</Text>
            </TouchableOpacity>
            {!showAnswer && (
              <TouchableOpacity
                style={styles.showAnswerButton}
                onPress={() => setShowAnswer(true)}
              >
                <Text style={styles.showAnswerText}>查看答案</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Answer */}
      {showAnswer && (
        <View style={styles.answerSection}>
          <Text style={styles.sectionTitle}>正确答案</Text>
          <Text style={styles.answerText}>{question.answer}</Text>
        </View>
      )}

      {/* AI Explanation */}
      <View style={styles.aiSection}>
        {!aiExplanation ? (
          <TouchableOpacity
            style={[styles.aiButton, aiLoading && styles.aiButtonDisabled]}
            onPress={getAIExplanation}
            disabled={aiLoading}
          >
            <Text style={styles.aiButtonText}>
              {aiLoading ? 'AI 思考中...' : '🤖 AI 讲解这道题'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.aiExplanation}>
            <Text style={styles.aiTitle}>🤖 AI 讲解</Text>
            <Text style={styles.aiContent}>{aiExplanation}</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  content: { padding: 20, paddingBottom: 60 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F7FA' },
  errorText: { fontSize: 15, color: '#8E8E93' },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#EBF3FC', borderRadius: 6 },
  typeBadgeText: { fontSize: 12, color: '#4A90D9', fontWeight: '500' },
  difficultyBadge: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#FFF7E6', borderRadius: 6 },
  difficultyBadgeText: { fontSize: 12, color: '#FA8C16', fontWeight: '500' },
  kpBadge: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#F0F0F0', borderRadius: 6 },
  kpBadgeText: { fontSize: 12, color: '#666', fontFamily: 'monospace' },
  kpName: { fontSize: 14, color: '#4A90D9', marginBottom: 12, fontWeight: '500' },
  stem: { fontSize: 18, lineHeight: 28, color: '#333', marginBottom: 20 },
  optionsContainer: { gap: 8, marginBottom: 20 },
  option: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
    backgroundColor: '#FFF', borderRadius: 10, borderWidth: 1, borderColor: '#E5E5EA',
  },
  optionCorrect: { borderColor: '#52C41A', backgroundColor: '#F6FFED' },
  optionLabel: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#F5F5F5', textAlign: 'center', lineHeight: 28, fontSize: 14, fontWeight: '700', color: '#333', marginRight: 10 },
  optionText: { flex: 1, fontSize: 15, color: '#333' },
  correctMark: { fontSize: 18, color: '#52C41A', fontWeight: '700' },
  solutionSection: { marginTop: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 12 },
  stepCard: {
    backgroundColor: '#FFF', borderRadius: 10, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: '#E5E5EA',
  },
  stepCardRevealed: { borderColor: '#4A90D9', backgroundColor: '#FAFCFF' },
  stepHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#EBF3FC', justifyContent: 'center', alignItems: 'center' },
  stepNumRevealed: { backgroundColor: '#4A90D9' },
  stepNumText: { fontSize: 13, fontWeight: '700', color: '#4A90D9' },
  stepNumTextRevealed: { color: '#FFF' },
  stepTitle: { fontSize: 14, color: '#333', flex: 1 },
  stepDetail: { marginTop: 10, paddingLeft: 38 },
  stepExpression: { fontSize: 15, color: '#333', fontFamily: 'monospace', backgroundColor: '#F8F9FC', padding: 12, borderRadius: 8, overflow: 'hidden' },
  stepHint: { fontSize: 13, color: '#FA8C16', marginTop: 6 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  revealAllButton: { flex: 1, height: 42, borderRadius: 8, borderWidth: 1, borderColor: '#4A90D9', justifyContent: 'center', alignItems: 'center' },
  revealAllText: { fontSize: 14, color: '#4A90D9', fontWeight: '600' },
  showAnswerButton: { flex: 1, height: 42, borderRadius: 8, backgroundColor: '#52C41A', justifyContent: 'center', alignItems: 'center' },
  showAnswerText: { fontSize: 14, color: '#FFF', fontWeight: '600' },
  answerSection: { marginTop: 20, backgroundColor: '#F6FFED', borderRadius: 10, padding: 16, borderWidth: 1, borderColor: '#B7EB8F' },
  answerText: { fontSize: 18, fontWeight: '700', color: '#52C41A', textAlign: 'center' },
  aiSection: { marginTop: 20, marginBottom: 20 },
  aiButton: { height: 46, backgroundColor: '#722ED1', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  aiButtonDisabled: { opacity: 0.6 },
  aiButtonText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  aiExplanation: { backgroundColor: '#FFF', borderRadius: 12, padding: 18, borderWidth: 1, borderColor: '#EFDBFF' },
  aiTitle: { fontSize: 15, fontWeight: '700', color: '#722ED1', marginBottom: 10 },
  aiContent: { fontSize: 14, lineHeight: 22, color: '#333' },
});
