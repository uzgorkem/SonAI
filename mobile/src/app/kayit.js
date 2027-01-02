// Çiftçi hesabı açma. Mühendis kaydı (diploma yükleme) şimdilik web sitesinden yapılır.
import { useState } from 'react'
import { Text } from 'react-native'
import { useAuth } from '../context/AuthContext'
import { Button, Card, Input, Screen } from '../components/ui'
import { C } from '../components/theme'

const normalizePhone = (v) => {
  const d = (v || '').replace(/\D/g, '')
  if (d.length === 10 && d.startsWith('5')) return '0' + d
  if (d.length === 12 && d.startsWith('90')) return '0' + d.slice(2)
  return d
}

export default function Register() {
  const { register } = useAuth()
  const [f, setF] = useState({ firstName: '', lastName: '', phone: '', password: '', password2: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  const phone = normalizePhone(f.phone)
  const phoneOk = /^05\d{9}$/.test(phone)
  const ready = f.firstName.trim() && f.lastName.trim() && phoneOk && f.password.length >= 6 && f.password === f.password2

  const submit = async () => {
    setBusy(true); setErr(null)
    try { await register({ firstName: f.firstName.trim(), lastName: f.lastName.trim(), phone, password: f.password }) }
    catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  return (
    <Screen>
      <Card style={{ gap: 14 }}>
        <Input label="Adınız" value={f.firstName} onChangeText={set('firstName')} autoCapitalize="words" />
        <Input label="Soyadınız" value={f.lastName} onChangeText={set('lastName')} autoCapitalize="words" />
        <Input label="Cep telefonu" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="05XX XXX XX XX"
          hint={f.phone && !phoneOk ? '05 ile başlayan 11 haneli numara yazın.' : 'Girişte bu numarayı kullanacaksınız.'} />
        <Input label="Şifre" value={f.password} onChangeText={set('password')} secureTextEntry hint="En az 6 karakter." />
        <Input label="Şifre (tekrar)" value={f.password2} onChangeText={set('password2')} secureTextEntry
          hint={f.password2 && f.password !== f.password2 ? 'Şifreler aynı değil.' : undefined} />
        {err && <Text style={{ color: C.red700, fontSize: 15, fontWeight: '600' }}>{err}</Text>}
        <Button big title="Hesabımı aç" loading={busy} disabled={!ready} onPress={submit} />
        <Text style={{ color: C.muted, fontSize: 14 }}>Ziraat mühendisi hesabı için diploma gerektiğinden kaydı şimdilik web sitesinden yapın.</Text>
      </Card>
    </Screen>
  )
}
