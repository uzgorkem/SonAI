import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sprout, Tractor, GraduationCap, ChevronRight } from 'lucide-react'
import { authApi } from '../api/services'
import { useAuth } from '../context/AuthContext'
import { Button, Card, Input, useToast } from '../components/ui'

export default function Login() {
  const { demoLogin, login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [busy, setBusy] = useState(null)
  const [form, setForm] = useState({ email: '', password: '' })

  useEffect(() => { authApi.demoUsers().then(setUsers).catch(() => {}) }, [])

  const go = async (key, fn) => {
    setBusy(key)
    try { await fn(); navigate('/') } catch (e) { toast(e.message, 'error') } finally { setBusy(null) }
  }
  const farmers = users.filter((u) => u.role === 'Farmer')

  return (
    <div className="min-h-full bg-forest-800 px-4 py-8">
      <div className="mx-auto max-w-md">
        <div className="mb-6 text-center text-white">
          <Sprout className="mx-auto size-14 text-soil-100" />
          <h1 className="mt-2 text-3xl font-extrabold">SonAI</h1>
          <p className="text-lg text-forest-100">Akıllı Tarım ve Saha Danışmanlığı</p>
        </div>

        <p className="mb-2 font-bold text-white">Hızlı giriş (demo)</p>
        <div className="grid gap-3">
          <button onClick={() => go('farmer', () => demoLogin('Farmer'))}
            className="flex min-h-20 items-center gap-4 rounded-2xl bg-white p-4 text-left shadow-lg active:scale-[.99]">
            <span className="rounded-xl bg-soil-100 p-3"><Tractor className="size-8 text-soil-700" /></span>
            <span className="flex-1"><span className="block text-xl font-extrabold text-forest-900">Çiftçi olarak gir</span><span className="text-stone-700">Arazi, hava, hesaplama, AI teşhis</span></span>
            <ChevronRight className="size-6 text-stone-500" />
          </button>
          <button onClick={() => go('eng', () => demoLogin('Engineer'))}
            className="flex min-h-20 items-center gap-4 rounded-2xl bg-white p-4 text-left shadow-lg active:scale-[.99]">
            <span className="rounded-xl bg-forest-100 p-3"><GraduationCap className="size-8 text-forest-800" /></span>
            <span className="flex-1"><span className="block text-xl font-extrabold text-forest-900">Ziraat Mühendisi olarak gir</span><span className="text-stone-700">Tüm çiftçiler, sorular, uyarılar</span></span>
            <ChevronRight className="size-6 text-stone-500" />
          </button>
        </div>

        {farmers.length > 0 && (
          <Card className="mt-4">
            <p className="mb-2 font-bold">Başka bir çiftçi seç</p>
            <div className="flex flex-wrap gap-2">
              {farmers.map((u) => (
                <Button key={u.id} variant="outline" size="sm" loading={busy === u.id} onClick={() => go(u.id, () => demoLogin('Farmer', u.id))}>
                  {u.fullName} <span className="font-normal text-stone-600">({u.district})</span>
                </Button>
              ))}
            </div>
          </Card>
        )}

        <Card className="mt-4">
          <p className="mb-3 font-bold">E-posta ile giriş</p>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); go('form', () => login(form.email, form.password)) }}>
            <Input label="E-posta" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="mehmet@sonai.app" />
            <Input label="Şifre" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Demo123!" />
            <Button className="w-full" loading={busy === 'form'}>Giriş yap</Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
