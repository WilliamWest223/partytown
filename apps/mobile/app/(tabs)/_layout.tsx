import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useRole } from '../../lib/useRole'

export default function TabLayout() {
  const { role } = useRole()
  const isVerified = role === 'verified_bar' || role === 'verified_frat' || role === 'admin'

  return (
    <Tabs
      screenOptions={{
        tabBarStyle: { backgroundColor: '#000', borderTopColor: '#2A2A2A', borderTopWidth: 1 },
        tabBarActiveTintColor: '#DC2626',
        tabBarInactiveTintColor: '#9CA3AF',
        headerStyle: { backgroundColor: '#000' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '900', letterSpacing: -0.5 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarIcon: ({ color, size }) => <Ionicons name="flame" size={size} color={color} />,
          headerTitle: 'PARTYTOWN',
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          href: isVerified ? '/(tabs)/messages' : null,
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'Create',
          href: isVerified ? '/(tabs)/create' : null,
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="events/[id]" options={{ href: null }} />
    </Tabs>
  )
}
