import { View, Text, StyleSheet } from 'react-native';

export default function ExamPaperResultScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>试卷结果</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F7FA' },
  title: { fontSize: 20, fontWeight: '700', color: '#333' },
});
