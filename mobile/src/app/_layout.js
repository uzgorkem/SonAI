import { Stack } from 'expo-router/stack'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from '../context/AuthContext'
import { ChatProvider } from '../context/ChatContext'
import { Spinner, ToastProvider } from '../components/ui'
import { C } from '../components/theme'
import { View } from 'react-native'

function Root() {
  const { ready, user } = useAuth()
  if (!ready) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: C.bg }}><Spinner /></View>
  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: C.forest800 }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' },
      contentStyle: { backgroundColor: C.bg },
    }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="giris" options={{ headerShown: false }} />
        <Stack.Screen name="kayit" options={{ title: 'Hesap aç' }} />
      </Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="arazi/[id]" options={{ title: 'Arazi' }} />
        <Stack.Screen name="sohbet/[id]" options={{ title: 'Sohbet' }} />
        <Stack.Screen name="is-kaydet" options={{ title: 'Yaptığım işi kaydet', presentation: 'modal' }} />
        <Stack.Screen name="hatirlatici" options={{ title: 'Hatırlatıcı ekle', presentation: 'modal' }} />
        <Stack.Screen name="receteler" options={{ title: 'Reçetelerim' }} />
        <Stack.Screen name="hava" options={{ title: 'Hava durumu' }} />
      </Stack.Protected>
      <Stack.Screen name="ayarlar" options={{ title: 'Sunucu ayarı' }} />
    </Stack>
  )
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ChatProvider>
          <ToastProvider>
            <StatusBar style="light" />
            <Root />
          </ToastProvider>
        </ChatProvider>
      </AuthProvider>
    </SafeAreaProvider>
  )
}
