import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { GRADE_INFO } from '../../src/constants/grades';

const GRADES = Object.entries(GRADE_INFO);

export default function QuestionBankScreen() {
  return (
    <ScrollView style={styles.container}>
      {/* Search */}
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="搜索知识点或题目..."
          placeholderTextColor="#C7C7CC"
        />
      </View>

      {/* Grade Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {GRADES.map(([key, info]) => (
          <TouchableOpacity key={key} style={styles.filterChip}>
            <Text style={styles.filterChipText}>{info.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Knowledge Point Tree Placeholder */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>知识点分类</Text>
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📚</Text>
          <Text style={styles.emptyTitle}>题库建设中</Text>
          <Text style={styles.emptySub}>
            题目和知识点浏览功能将在后续版本中开放
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  searchBar: { paddingHorizontal: 16, paddingTop: 16 },
  searchInput: {
    height: 44, backgroundColor: '#FFF', borderRadius: 10,
    paddingHorizontal: 16, fontSize: 15, borderWidth: 1, borderColor: '#E5E5EA',
  },
  filterRow: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#FFF', marginRight: 8, borderWidth: 1, borderColor: '#E5E5EA',
  },
  filterChipText: { fontSize: 13, color: '#333' },
  section: { marginTop: 16, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 12 },
  emptyState: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 32, alignItems: 'center',
    borderWidth: 1, borderColor: '#E5E5EA', borderStyle: 'dashed',
  },
  emptyIcon: { fontSize: 36, marginBottom: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
  emptySub: { fontSize: 13, color: '#8E8E93', textAlign: 'center', marginTop: 6 },
});
