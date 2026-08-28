import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/useTheme';

const TAB_ICONS: Record<string, { focused: keyof typeof Ionicons.glyphMap; unfocused: keyof typeof Ionicons.glyphMap }> = {
  index: { focused: 'home', unfocused: 'home-outline' },
  planner: { focused: 'calendar', unfocused: 'calendar-outline' },
  courses: { focused: 'book', unfocused: 'book-outline' },
  habits: { focused: 'checkmark-circle', unfocused: 'checkmark-circle-outline' },
  focus: { focused: 'timer', unfocused: 'timer-outline' },
};

export default function TabsLayout() {
  const { resolved, tokens } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tokens.accent,
        tabBarInactiveTintColor: tokens.textTertiary,
        tabBarStyle: {
          backgroundColor: tokens.tabBar,
          borderTopColor: tokens.tabBarBorder,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? TAB_ICONS.index.focused : TAB_ICONS.index.unfocused}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="planner"
        options={{
          title: 'Planner',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? TAB_ICONS.planner.focused : TAB_ICONS.planner.unfocused}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="courses"
        options={{
          title: 'Mata Kuliah',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? TAB_ICONS.courses.focused : TAB_ICONS.courses.unfocused}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Habits',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? TAB_ICONS.habits.focused : TAB_ICONS.habits.unfocused}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="focus"
        options={{
          title: 'Fokus',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? TAB_ICONS.focus.focused : TAB_ICONS.focus.unfocused}
              size={22}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
