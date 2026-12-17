// Sunucu ayarı: gerçek sunucu adresi ya da internetsiz örnek mod.
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuth } from '../context/AuthContext'
import { DEFAULT_API_URL, resetDemoData } from '../api/client'
import { Button, Card, Choice, Input, Screen, useToast } from '../components/ui'
import { C } from '../components/theme'

export default function Settings() {
  const { config, changeConfig } = useAuth()
  const router = useRouter()
  const toast = useToast()
  const [mode, setMode] = useState(config.mode)
  const [url, setUrl] = useState(config.apiUrl)
  const save = async () => {
    await changeConfig({ mode, apiUrl: url })
    toast('Kaydedildi. Yeniden giriş yapın.')
    router.back()
  }
  return (
    <Screen>
      <Card style={{ gap: 14 }}>
        <Text style={{ fontSize: 16, color: C.sub }}>Uygulama verileri nereden alsın?</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Choice style={{ flex: 1 }} active={mode === 'live'} label="Sunucu" onPress={() => setMode('live')} />
          <Choice style={{ flex: 1 }} active={mode === 'demo'} label="İnternetsiz örnek" onPress={() => setMode('demo')} />
        </View>
        {mode === 'live' ? (
          <>
            <Input label="Sunucu (API) adresi" value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url"
              hint={`Varsayılan: ${DEFAULT_API_URL}. Bilgisayarınızda çalışan API için http://192.168.x.x:5080 yazın.`} />
            <Button title="Varsayılana dön" variant="ghost" onPress={() => setUrl(DEFAULT_API_URL)} />
          </>
        ) : (
          <>
            <Text style={{ fontSize: 15, color: C.sub }}>Telefondaki örnek verilerle çalışır, hiçbir şey sunucuya gitmez. Denemek ve tanıtım için.</Text>
            <Button title="Örnek verileri sıfırla" variant="secondary" onPress={async () => { await resetDemoData(); toast('Örnek veriler uygulama yeniden açılınca baştan kurulur.') }} />
          </>
        )}
        <Button big title="Kaydet" onPress={save} />
        <Text style={{ fontSize: 13, color: C.muted }}>Değiştirince oturum kapanır.</Text>
      </Card>
    </Screen>
  )
}
