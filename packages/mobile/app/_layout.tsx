import { useEffect } from 'react';
import { Stack, Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../src/stores/auth.store';

export default function RootLayout() {
  const { isLoading, isAuthenticated, loadPersistedAuth } = useAuthStore();

  useEffect(() => {
    loadPersistedAuth();
  }, []);

  if (isLoading) {
    // Could show a splash screen here
    return null;
  }

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="(auth)" />
        ) : (
          <Stack.Screen name="(tabs)" />
        )}
        <Stack.Screen
          name="assessment/[id]"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="assessment/[id]/result"
          options={{ headerShown: true, title: '测评结果' }}
        />
        <Stack.Screen
          name="ppt/[id]"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="exam-paper/[id]"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="exam-paper/[id]/result"
          options={{ headerShown: true, title: '试卷结果' }}
        />
        <Stack.Screen
          name="question/[id]"
          options={{ headerShown: true, title: '题目详情' }}
        />
        <Stack.Screen
          name="chat/[context]"
          options={{ presentation: 'modal', title: 'AI 辅导' }}
        />
      </Stack>
    </>
  );
}
