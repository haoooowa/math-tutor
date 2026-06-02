import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Link, router } from 'expo-router';
import { api } from '../../src/services/api';
import { useAuthStore } from '../../src/stores/auth.store';

export default function RegisterScreen() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'parent' | 'tutor'>('parent');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);

  const handleRegister = async () => {
    if (!phone.trim() || !password.trim() || !displayName.trim()) {
      Alert.alert('提示', '请填写所有必填项');
      return;
    }
    if (password.length < 6) {
      Alert.alert('提示', '密码至少需要6位');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        phone: phone.trim(),
        password,
        displayName: displayName.trim(),
        role,
      });
      const { accessToken, refreshToken, user } = response.data;
      await login(accessToken, refreshToken, user);
      router.replace('/(tabs)/home');
    } catch (err: any) {
      const message = err.response?.data?.message || '注册失败，请稍后再试';
      Alert.alert('注册失败', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>创建账号</Text>
          <Text style={styles.subtitle}>加入数学家教，开启精准辅导</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>昵称</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入您的昵称"
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="none"
          />

          <Text style={styles.label}>手机号</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入手机号"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            maxLength={11}
            autoCapitalize="none"
          />

          <Text style={styles.label}>密码</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入密码（至少6位）"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
          />

          <Text style={styles.label}>角色</Text>
          <View style={styles.roleRow}>
            <TouchableOpacity
              style={[styles.roleChip, role === 'parent' && styles.roleChipActive]}
              onPress={() => setRole('parent')}
            >
              <Text style={[styles.roleText, role === 'parent' && styles.roleTextActive]}>家长</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleChip, role === 'tutor' && styles.roleChipActive]}
              onPress={() => setRole('tutor')}
            >
              <Text style={[styles.roleText, role === 'tutor' && styles.roleTextActive]}>家教</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? '注册中...' : '注 册'}</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>已有账号？</Text>
            <Link href="/(auth)/login" style={styles.link}>
              <Text style={styles.linkText}>去登录</Text>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 32 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#4A90D9', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#8E8E93' },
  form: { backgroundColor: '#FFF', borderRadius: 16, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  label: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 6, marginTop: 12 },
  input: { height: 48, borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 10, paddingHorizontal: 14, fontSize: 16, backgroundColor: '#FAFAFA' },
  roleRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  roleChip: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#E5E5EA', justifyContent: 'center', alignItems: 'center' },
  roleChipActive: { borderColor: '#4A90D9', backgroundColor: '#EBF3FC' },
  roleText: { fontSize: 15, color: '#8E8E93' },
  roleTextActive: { color: '#4A90D9', fontWeight: '600' },
  button: { height: 50, backgroundColor: '#4A90D9', borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20, gap: 4 },
  footerText: { fontSize: 14, color: '#8E8E93' },
  link: {},
  linkText: { fontSize: 14, color: '#4A90D9', fontWeight: '600' },
});
