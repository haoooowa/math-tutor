import { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  FlatList, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useStudentStore } from '../../src/stores/student.store';
import { api } from '../../src/services/api';
import { GRADE_INFO } from '../../src/constants/grades';

interface ChatMessage {
  id: string;
  role: 'student' | 'tutor';
  content: string;
  timestamp: Date;
}

export default function ChatScreen() {
  const { context: contextParam } = useLocalSearchParams<{ context?: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '0',
      role: 'tutor',
      content: '你好！我是你的数学辅导 AI。有什么数学问题我可以帮你吗？我会用提问的方式引导你找到答案 😊',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const { activeStudentId, getActiveStudent } = useStudentStore();
  const student = getActiveStudent();

  const gradeLabel = student
    ? GRADE_INFO[student.grade as keyof typeof GRADE_INFO]?.label || student.grade
    : '未知';

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'student',
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Scroll to bottom
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const response = await api.post('/chat/tutor', {
        message: text,
        history: messages.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        context: {
          studentGrade: gradeLabel,
          currentTopic: contextParam || '数学',
        },
      });

      const tutorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'tutor',
        content: response.data.reply,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, tutorMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'tutor',
        content: '抱歉，我暂时无法回答。请稍后再试 🙏',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [input, loading, messages, gradeLabel, contextParam]);

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isStudent = item.role === 'student';
    return (
      <View style={[styles.messageRow, isStudent && styles.messageRowStudent]}>
        <View style={[styles.avatar, isStudent ? styles.avatarStudent : styles.avatarTutor]}>
          <Text style={styles.avatarText}>{isStudent ? '我' : 'AI'}</Text>
        </View>
        <View
          style={[
            styles.messageBubble,
            isStudent ? styles.bubbleStudent : styles.bubbleTutor,
          ]}
        >
          <Text style={[styles.messageText, isStudent && styles.messageTextStudent]}>
            {item.content}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Header Info */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI 数学辅导</Text>
        <Text style={styles.headerSub}>
          {gradeLabel} · {contextParam || '通用'} · 苏格拉底式引导
        </Text>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Text style={styles.emptyIcon}>🤖</Text>
            <Text style={styles.emptyText}>开始提问吧！</Text>
          </View>
        }
      />

      {/* Loading Indicator */}
      {loading && (
        <View style={styles.typingBar}>
          <ActivityIndicator size="small" color="#4A90D9" />
          <Text style={styles.typingText}>AI 正在思考...</Text>
        </View>
      )}

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="输入数学问题..."
          placeholderTextColor="#C7C7CC"
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={500}
          returnKeyType="send"
          onSubmitEditing={sendMessage}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!input.trim() || loading) && styles.sendButtonDisabled]}
          onPress={sendMessage}
          disabled={!input.trim() || loading}
        >
          <Text style={styles.sendText}>发送</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  header: {
    backgroundColor: '#4A90D9', paddingHorizontal: 16, paddingVertical: 12,
    borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#FFF' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  messagesList: { padding: 16, paddingBottom: 8 },
  emptyChat: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 14, color: '#8E8E93' },
  messageRow: { flexDirection: 'row', marginBottom: 16, gap: 8, alignItems: 'flex-end' },
  messageRowStudent: { flexDirection: 'row-reverse' },
  avatar: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  avatarTutor: { backgroundColor: '#722ED1' },
  avatarStudent: { backgroundColor: '#4A90D9' },
  avatarText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  messageBubble: { maxWidth: '75%', borderRadius: 16, padding: 14 },
  bubbleTutor: { backgroundColor: '#FFF', borderBottomLeftRadius: 4 },
  bubbleStudent: { backgroundColor: '#4A90D9', borderBottomRightRadius: 4 },
  messageText: { fontSize: 15, lineHeight: 22, color: '#333' },
  messageTextStudent: { color: '#FFF' },
  typingBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  typingText: { fontSize: 13, color: '#8E8E93' },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    padding: 12, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#E5E5EA',
  },
  input: {
    flex: 1, maxHeight: 100, backgroundColor: '#F5F7FA',
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 15, lineHeight: 20,
  },
  sendButton: {
    width: 56, height: 40, borderRadius: 20, backgroundColor: '#4A90D9',
    justifyContent: 'center', alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#C8D6E5' },
  sendText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
});
