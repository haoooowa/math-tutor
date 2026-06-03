import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, Modal } from 'react-native';
import { useAuthStore } from '../../src/stores/auth.store';
import { useStudentStore } from '../../src/stores/student.store';
import { api } from '../../src/services/api';
import { GRADE_INFO } from '../../src/constants/grades';

const GRADE_OPTIONS = Object.entries(GRADE_INFO).map(([value, info]) => ({
  value,
  label: info.label,
}));

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const { students, fetchStudents, setActiveStudent } = useStudentStore();
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGrade, setNewGrade] = useState('7');
  const [newSchool, setNewSchool] = useState('');
  const [adding, setAdding] = useState(false);

  const handleLogout = () => {
    Alert.alert('退出登录', '确定要退出登录吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '退出',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  const handleAddStudent = async () => {
    if (!newName.trim()) {
      Alert.alert('提示', '请输入学生姓名');
      return;
    }
    setAdding(true);
    try {
      await api.post('/students', {
        name: newName.trim(),
        grade: newGrade,
        school: newSchool.trim() || undefined,
      });
      await fetchStudents();
      setShowAddStudent(false);
      setNewName('');
      setNewSchool('');
    } catch (err: any) {
      Alert.alert('添加失败', err.response?.data?.message || '请稍后再试');
    } finally {
      setAdding(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* User Info */}
      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.displayName || 'U')[0]}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{user?.displayName}</Text>
          <Text style={styles.userPhone}>{user?.phone}</Text>
          <Text style={styles.userRole}>{user?.role === 'tutor' ? '家教老师' : '家长'}</Text>
        </View>
      </View>

      {/* Students */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>我的学生</Text>
          <TouchableOpacity onPress={() => setShowAddStudent(true)}>
            <Text style={styles.addButton}>+ 添加</Text>
          </TouchableOpacity>
        </View>

        {students.length === 0 ? (
          <View style={styles.emptyStudents}>
            <Text style={styles.emptyText}>暂无学生，点击右上角添加</Text>
          </View>
        ) : (
          students.map((student) => (
            <TouchableOpacity
              key={student.id}
              style={styles.studentCard}
              onPress={() => {
                setActiveStudent(student.id);
                Alert.alert('已切换', `当前学生：${student.name}`);
              }}
            >
              <View style={styles.studentAvatar}>
                <Text style={styles.studentAvatarText}>{student.name[0]}</Text>
              </View>
              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.studentGrade}>
                  {GRADE_INFO[student.grade as keyof typeof GRADE_INFO]?.label || student.grade}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>退出登录</Text>
      </TouchableOpacity>

      {/* Add Student Modal */}
      <Modal visible={showAddStudent} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>添加学生</Text>

            <Text style={styles.label}>姓名 *</Text>
            <TextInput
              style={styles.input}
              placeholder="请输入学生姓名"
              value={newName}
              onChangeText={setNewName}
            />

            <Text style={styles.label}>年级</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.gradeRow}>
              {GRADE_OPTIONS.map((g) => (
                <TouchableOpacity
                  key={g.value}
                  style={[styles.gradeChip, newGrade === g.value && styles.gradeChipActive]}
                  onPress={() => setNewGrade(g.value)}
                >
                  <Text style={[styles.gradeChipText, newGrade === g.value && styles.gradeChipTextActive]}>
                    {g.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>学校（选填）</Text>
            <TextInput
              style={styles.input}
              placeholder="请输入学校名称"
              value={newSchool}
              onChangeText={setNewSchool}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowAddStudent(false)}>
                <Text style={styles.cancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, adding && styles.buttonDisabled]}
                onPress={handleAddStudent}
                disabled={adding}
              >
                <Text style={styles.confirmText}>{adding ? '添加中...' : '确认添加'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  userCard: {
    backgroundColor: '#4A90D9', margin: 16, borderRadius: 16,
    padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: 'bold', color: '#FFF' },
  userInfo: { flex: 1 },
  userName: { fontSize: 20, fontWeight: 'bold', color: '#FFF' },
  userPhone: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  userRole: {
    fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4,
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 2,
    borderRadius: 10, alignSelf: 'flex-start',
  },
  section: { marginHorizontal: 16, marginTop: 12 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#333' },
  addButton: { fontSize: 15, color: '#4A90D9', fontWeight: '600' },
  emptyStudents: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 24, alignItems: 'center',
    borderWidth: 1, borderColor: '#E5E5EA', borderStyle: 'dashed',
  },
  emptyText: { fontSize: 14, color: '#8E8E93' },
  studentCard: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 8,
  },
  studentAvatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#EBF3FC',
    justifyContent: 'center', alignItems: 'center',
  },
  studentAvatarText: { fontSize: 18, fontWeight: '600', color: '#4A90D9' },
  studentInfo: { flex: 1 },
  studentName: { fontSize: 16, fontWeight: '600', color: '#333' },
  studentGrade: { fontSize: 13, color: '#8E8E93', marginTop: 2 },
  logoutButton: {
    marginHorizontal: 16, marginTop: 32, marginBottom: 40,
    height: 48, borderRadius: 12, backgroundColor: '#FFF',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#FF3B30',
  },
  logoutText: { color: '#FF3B30', fontSize: 16, fontWeight: '600' },
  // Modal styles
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, maxHeight: '80%',
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 20, textAlign: 'center' },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6, marginTop: 12 },
  input: {
    height: 46, borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 10,
    paddingHorizontal: 14, fontSize: 15, backgroundColor: '#FAFAFA',
  },
  gradeRow: { flexDirection: 'row', marginTop: 4, marginBottom: 8 },
  gradeChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#F5F5F5', marginRight: 8, borderWidth: 1, borderColor: '#E5E5EA',
  },
  gradeChipActive: { borderColor: '#4A90D9', backgroundColor: '#EBF3FC' },
  gradeChipText: { fontSize: 13, color: '#666' },
  gradeChipTextActive: { color: '#4A90D9', fontWeight: '600' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelButton: {
    flex: 1, height: 46, borderRadius: 10, borderWidth: 1, borderColor: '#E5E5EA',
    justifyContent: 'center', alignItems: 'center',
  },
  cancelText: { fontSize: 15, color: '#666' },
  confirmButton: {
    flex: 1, height: 46, borderRadius: 10, backgroundColor: '#4A90D9',
    justifyContent: 'center', alignItems: 'center',
  },
  confirmText: { fontSize: 15, color: '#FFF', fontWeight: '600' },
  buttonDisabled: { opacity: 0.6 },
});
