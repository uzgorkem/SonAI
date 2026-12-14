import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, GraduationCap, ShieldCheck, Sprout, Tractor } from 'lucide-react'
import { authApi } from '../api/services'
import { useAuth } from '../context/AuthContext'
import Register from './Register'
import { Button, Input, useToast } from '../components/ui'

function RoleButton({ icon: Icon, title, sub, onClick }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-forest-700 hover:bg-forest-50/40">
      <span className="grid size-11 place-items-center rounded-lg bg-zinc-100 text-zinc-700"><Icon className="size-5" /></span>
      <span className="min-w-0 flex-1"><span className="block font-medium text-zinc-900">{title}</span><span className="text-sm text-zinc-500">{sub}</span></span>
      <ChevronRight className="size-5 text-zinc-400" />
    </button>
  )
}

export default function Login() {
  const { demoLogin, login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [busy, setBusy] = useState(null)
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [mode, setMode] = useState('login')

  useEffect(() => { authApi.demoUsers().then(setUsers).catch(() => {}) }, [])
  const go = async (key, fn) => {
    setBusy(key)
    try { await fn(); navigate('/') } catch (e) { toast(e.message, 'error') } finally { setBusy(null) }
  }
  const farmers = users.filter((u) => u.role === 'Farmer')
  if (mode === 'register') return <Register onBack={() => setMode('login')} />

  return (
    <div className="min-h-full bg-cream px-4 py-10 md:py-16">
      <div className="mx-auto max-w-sm">
        <div className="mb-8">
          <span className="grid size-10 place-items-center rounded-lg bg-forest-800 text-white"><Sprout className="size-5" /></span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">Hero Bahçem</h1>
          <p className="text-zinc-500">Akıllı tarım ve saha danışmanlığı</p>
        </div>

        <p className="mb-2 text-sm font-medium text-zinc-500">Demo girişi</p>
        <div className="space-y-2">
          <RoleButton icon={Tractor} title="Çiftçi" sub="Arazi, hava, hesaplama, teşhis" onClick={() => go('farmer', () => demoLogin('Farmer'))} />
          <RoleButton icon={GraduationCap} title="Ziraat mühendisi" sub="Bağlı çiftçiler, reçeteler, uyarılar" onClick={() => go('eng', () => demoLogin('Engineer'))} />
          <RoleButton icon={ShieldCheck} title="Sistem yöneticisi" sub="Forum kategorileri, denetim, kullanıcılar" onClick={() => go('admin', () => demoLogin('Admin'))} />
        </div>

        {farmers.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium text-zinc-500">Başka bir çiftçi</p>
            <div className="flex flex-wrap gap-2">
              {farmers.map((u) => (
                <button key={u.id} onClick={() => go(u.id, () => demoLogin('Farmer', u.id))}
                  className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-700 hover:border-zinc-400">
                  {u.fullName} <span className="text-zinc-400">· {u.district}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="my-6 flex items-center gap-3 text-xs text-zinc-400"><span className="h-px flex-1 bg-zinc-200" />veya<span className="h-px flex-1 bg-zinc-200" /></div>

        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); go('form', () => login(form.identifier, form.password)) }}>
          <Input label="Telefon veya e-posta" autoComplete="username" value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} placeholder="05XX XXX XX XX" />
          <Input label="Şifre" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Demo123!" />
          <Button className="w-full" loading={busy === 'form'}>Giriş yap</Button>
        </form>
        <p className="mt-4 text-center text-sm text-zinc-600">Hesabınız yok mu? <button onClick={() => setMode('register')} className="font-medium text-forest-800 underline">Hesap oluştur</button></p>
      </div>
    </div>
  )
}
