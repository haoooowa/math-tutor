import { Tabs } from 'expo-router';
import { Text, StyleSheet } from 'react-native';

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  const icons: Record<string, string> = {
    '首页': '🏠',
    '辅导': '📖',
    '题库': '📚',
    '学情': '📊',
    '我的': '👤',
  };
  return (
    <Text style={[styles.tabIcon, focused && styles.tabIconActive]}>
      {icons[label] || '📐'}
    </Text>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#4A90D9' },
        headerTintColor: '#FFF',
        headerTitleStyle: { fontWeight: '600' },
        tabBarActiveTintColor: '#4A90D9',
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
          paddingTop: 4,
          backgroundColor: '#FFF',
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: '首页',
          headerTitle: '数学家教',
          tabBarIcon: ({ focused }) => <TabIcon label="首页" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="tutoring"
        options={{
          title: '辅导',
          headerTitle: '辅导中心',
          tabBarIcon: ({ focused }) => <TabIcon label="辅导" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="question-bank"
        options={{
          title: '题库',
          headerTitle: '题库',
          tabBarIcon: ({ focused }) => <TabIcon label="题库" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: '学情',
          headerTitle: '学习情况',
          tabBarIcon: ({ focused }) => <TabIcon label="学情" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: '我的',
          headerTitle: '个人中心',
          tabBarIcon: ({ focused }) => <TabIcon label="我的" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    fontSize: 22,
    opacity: 0.5,
  },
  tabIconActive: {
    opacity: 1,
  },
});
