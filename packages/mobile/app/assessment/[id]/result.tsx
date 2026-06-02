import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

interface KnowledgeGap {
  knowledgePointId: string;
  knowledgePointName: string;
  code: string;
  mastery: number;
  priority: number;
  recommendedActions: string[];
}

interface Strategy {
  type: 'review' | 'practice' | 'advance';
  knowledgePointId: string;
  knowledgePointName: string;
  reason: string;
  suggestedContent: { pptIds?: string[]; questionIds?: string[]; examPaperIds?: string[] };
}

interface ResultData {
  id: string;
  overallScore: number;
  theta: number;
  questionsAnswered: number;
  correctCount: number;
  knowledgeGaps: KnowledgeGap[];
  recommendedStrategies: Strategy[];
}

export default function AssessmentResultScreen() {
  const { resultData } = useLocalSearchParams<{ resultData?: string }>();
  const [result, setResult] = useState<ResultData | null>(null);

  useEffect(() => {
    if (resultData) {
      try {
        setResult(JSON.parse(resultData));
      } catch {
        // Fallback: fetch from API
      }
    }
  }, [resultData]);

  if (!result) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4A90D9" />
        <Text style={styles.loadingText}>加载结果中...</Text>
      </View>
    );
  }

  const scoreColor =
    result.overallScore >= 80 ? '#52C41A' :
    result.overallScore >= 60 ? '#FA8C16' : '#FF4D4F';

  const scoreLevel =
    result.overallScore >= 90 ? '优秀' :
    result.overallScore >= 80 ? '良好' :
    result.overallScore >= 60 ? '中等' :
    result.overallScore >= 40 ? '需要加强' : '急需提高';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Score Circle */}
      <View style={styles.scoreSection}>
        <View style={[styles.scoreCircle, { borderColor: scoreColor }]}>
          <Text style={[styles.scoreValue, { color: scoreColor }]}>
            {result.overallScore}
          </Text>
          <Text style={styles.scoreUnit}>分</Text>
        </View>
        <Text style={[styles.scoreLevel, { color: scoreColor }]}>{scoreLevel}</Text>

        <View style={styles.scoreStats}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{result.questionsAnswered}</Text>
            <Text style={styles.statLabel}>答题数</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{result.correctCount}</Text>
            <Text style={styles.statLabel}>正确</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {result.questionsAnswered > 0
                ? Math.round((result.correctCount / result.questionsAnswered) * 100)
                : 0}%
            </Text>
            <Text style={styles.statLabel}>正确率</Text>
          </View>
        </View>
      </View>

      {/* Knowledge Gaps */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>知识薄弱点</Text>
        {result.knowledgeGaps.length === 0 ? (
          <Text style={styles.emptyText}>暂无数据</Text>
        ) : (
          result.knowledgeGaps.filter((g) => g.mastery < 80).slice(0, 5).map((gap) => (
            <View key={gap.knowledgePointId} style={styles.gapCard}>
              <View style={styles.gapHeader}>
                <View style={[styles.priorityBadge, gap.priority === 1 && styles.priorityHigh]}>
                  <Text style={styles.priorityText}>
                    {gap.priority === 1 ? '急需' : gap.priority === 2 ? '加强' : '巩固'}
                  </Text>
                </View>
                <Text style={styles.gapName}>{gap.knowledgePointName}</Text>
                <Text style={[styles.gapScore, gap.mastery < 40 && styles.gapScoreLow]}>
                  {gap.mastery}%
                </Text>
              </View>
              <View style={styles.gapActions}>
                {gap.recommendedActions.map((action, i) => (
                  <Text key={i} style={styles.gapAction}>• {action}</Text>
                ))}
              </View>
            </View>
          ))
        )}
      </View>

      {/* Recommended Strategies */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>辅导建议</Text>
        {result.recommendedStrategies.length === 0 ? (
          <Text style={styles.emptyText}>暂无建议</Text>
        ) : (
          result.recommendedStrategies.map((strategy, i) => (
            <View key={i} style={styles.strategyCard}>
              <View style={styles.strategyHeader}>
                <View style={[
                  styles.strategyType,
                  strategy.type === 'review' && styles.strategyReview,
                  strategy.type === 'practice' && styles.strategyPractice,
                  strategy.type === 'advance' && styles.strategyAdvance,
                ]}>
                  <Text style={styles.strategyTypeText}>
                    {strategy.type === 'review' ? '复习' : strategy.type === 'practice' ? '练习' : '提高'}
                  </Text>
                </View>
                <Text style={styles.strategyKp}>{strategy.knowledgePointName}</Text>
              </View>
              <Text style={styles.strategyReason}>{strategy.reason}</Text>
            </View>
          ))
        )}
      </View>

      {/* Actions */}
      <View style={styles.actionSection}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.replace('/(tabs)/tutoring')}
        >
          <Text style={styles.primaryButtonText}>查看辅导计划</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.replace('/(tabs)/home')}
        >
          <Text style={styles.secondaryButtonText}>返回首页</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  content: { padding: 20, paddingBottom: 40 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F7FA' },
  loadingText: { fontSize: 15, color: '#8E8E93', marginTop: 12 },
  scoreSection: { alignItems: 'center', paddingVertical: 24 },
  scoreCircle: {
    width: 130, height: 130, borderRadius: 65, borderWidth: 4,
    justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF',
  },
  scoreValue: { fontSize: 44, fontWeight: 'bold' },
  scoreUnit: { fontSize: 15, color: '#8E8E93' },
  scoreLevel: { fontSize: 20, fontWeight: '700', marginTop: 10 },
  scoreStats: { flexDirection: 'row', gap: 32, marginTop: 20 },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '700', color: '#333' },
  statLabel: { fontSize: 12, color: '#8E8E93', marginTop: 2 },
  section: { marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 12 },
  emptyText: { fontSize: 14, color: '#8E8E93' },
  gapCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, marginBottom: 10 },
  gapHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  priorityBadge: { paddingHorizontal: 8, paddingVertical: 3, backgroundColor: '#FFF7E6', borderRadius: 4 },
  priorityHigh: { backgroundColor: '#FFF2F0' },
  priorityText: { fontSize: 11, fontWeight: '600', color: '#FA8C16' },
  gapName: { flex: 1, fontSize: 15, fontWeight: '600', color: '#333' },
  gapScore: { fontSize: 18, fontWeight: 'bold', color: '#FA8C16' },
  gapScoreLow: { color: '#FF4D4F' },
  gapActions: { marginTop: 10, paddingLeft: 4 },
  gapAction: { fontSize: 13, color: '#666', lineHeight: 20, marginBottom: 2 },
  strategyCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, marginBottom: 10 },
  strategyHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  strategyType: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#F5F5F5', borderRadius: 6 },
  strategyReview: { backgroundColor: '#FFF2F0' },
  strategyPractice: { backgroundColor: '#FFF7E6' },
  strategyAdvance: { backgroundColor: '#F6FFED' },
  strategyTypeText: { fontSize: 12, fontWeight: '600', color: '#333' },
  strategyKp: { fontSize: 15, fontWeight: '600', color: '#333', flex: 1 },
  strategyReason: { fontSize: 13, color: '#666', lineHeight: 18 },
  actionSection: { marginTop: 32, gap: 10 },
  primaryButton: {
    height: 50, backgroundColor: '#4A90D9', borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  primaryButtonText: { color: '#FFF', fontSize: 17, fontWeight: '600' },
  secondaryButton: {
    height: 46, justifyContent: 'center', alignItems: 'center',
  },
  secondaryButtonText: { fontSize: 15, color: '#8E8E93' },
});
