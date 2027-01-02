// Giriş: telefon/e-posta + şifre, tek dokunuşla demo girişi, hesap açma ve sunucu ayarı.
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Link, useRouter } from 'expo-router'
import { Sprout, Tractor, WifiOff } from 'lucide-react-native'
import { useAuth } from '../context/AuthContext'
import { Button, Card, Input, s } from '../components/ui'
import { C } from '../components/theme'

export default function Login() {
  const { login, demoLogin, config, changeConfig } = useAuth()
  const router = useRouter()
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState(null)

  const run = async (key, fn) => {
    setBusy(key); setErr(null)
    try { await fn() } catch (e) { setErr(e) } finally { setBusy(null) }
  }
  const demo = config.mode === 'demo'

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.forest800 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginTop: 24, marginBottom: 24 }}>
            <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Sprout size={40} color={C.forest800} />
            </View>
            <Text style={{ color: '#fff', fontSize: 32, fontWeight: '800', marginTop: 12 }}>SonAI</Text>
            <Text style={{ color: C.forest100, fontSize: 16, marginTop: 4, textAlign: 'center' }}>Tarlanız, mühendisiniz ve hava durumu tek yerde</Text>
          </View>

          <Card style={{ gap: 14 }}>
            <Text style={s.h2}>Giriş yap</Text>
            <Input label="Telefon veya e-posta" value={id} onChangeText={setId} autoCapitalize="none" keyboardType="email-address" placeholder="0532 111 11 11" autoComplete="username" />
            <Input label="Şifre" value={pw} onChangeText={setPw} secureTextEntry placeholder="Şifreniz" autoComplete="password" />
            {err && <Text style={{ color: C.red700, fontSize: 15, fontWeight: '600' }}>{err.message}</Text>}
            <Button big title="Giriş yap" loading={busy === 'login'} disabled={!id.trim() || !pw} onPress={() => run('login', () => login(id.trim(), pw))} />
            <Link href="/kayit" asChild>
              <Pressable style={{ alignItems: 'center', paddingVertical: 6 }}><Text style={{ color: C.forest800, fontSize: 16, fontWeight: '700' }}>Hesabınız yok mu? Hesap açın</Text></Pressable>
            </Link>
          </Card>

          <Card style={{ gap: 10, marginTop: 16 }}>
            <Text style={s.h2}>Denemek için</Text>
            <Text style={{ color: C.sub, fontSize: 15 }}>Şifresiz, örnek bir hesapla girin.</Text>
            <Button big icon={Tractor} title="Çiftçi olarak dene" loading={busy === 'farmer'} onPress={() => run('farmer', () => demoLogin('Farmer'))} />
            <Button title="Ziraat mühendisi olarak dene" variant="secondary" loading={busy === 'eng'} onPress={() => run('eng', () => demoLogin('Engineer'))} />
            {err?.status === 0 && !demo && (
              <Button icon={WifiOff} title="İnternetsiz örnek verilerle aç" variant="secondary"
                onPress={() => run('offline', async () => { await changeConfig({ mode: 'demo' }); await demoLogin('Farmer') })} />
            )}
          </Card>

          <Pressable onPress={() => router.push('/ayarlar')} style={{ marginTop: 18, alignItems: 'center', padding: 8 }}>
            <Text style={{ color: C.forest100, fontSize: 14, textAlign: 'center' }}>
              {demo ? 'İnternetsiz örnek mod açık' : `Sunucu: ${config.apiUrl.replace(/^https?:\/\//, '')}`}{'  ·  '}<Text style={{ fontWeight: '700', color: '#fff' }}>Değiştir</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
