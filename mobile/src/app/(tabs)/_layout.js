import { Tabs } from 'expo-router/js-tabs'
import { CalendarDays, House, Map, Menu, MessageCircle } from 'lucide-react-native'
import { useChat } from '../../context/ChatContext'
import { C } from '../../components/theme'

export default function TabsLayout() {
  const { unread } = useChat()
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: C.forest800 }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' },
      tabBarActiveTintColor: C.forest800, tabBarInactiveTintColor: '#71717a',
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' }, tabBarStyle: { minHeight: 64, paddingTop: 6 },
      sceneStyle: { backgroundColor: C.bg },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Ana sayfa', headerTitle: 'SonAI', tabBarIcon: ({ color }) => <House color={color} size={24} /> }} />
      <Tabs.Screen name="araziler" options={{ title: 'Arazilerim', tabBarIcon: ({ color }) => <Map color={color} size={24} /> }} />
      <Tabs.Screen name="takvim" options={{ title: 'Takvim', tabBarIcon: ({ color }) => <CalendarDays color={color} size={24} /> }} />
      <Tabs.Screen name="mesajlar" options={{ title: 'Mesajlar', tabBarBadge: unread > 0 ? unread : undefined, tabBarIcon: ({ color }) => <MessageCircle color={color} size={24} /> }} />
      <Tabs.Screen name="diger" options={{ title: 'Diğer', tabBarIcon: ({ color }) => <Menu color={color} size={24} /> }} />
    </Tabs>
  )
}
