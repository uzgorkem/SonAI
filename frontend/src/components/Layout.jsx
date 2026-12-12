import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Bot, Calculator, CloudSun, LogOut, Map, MessagesSquare, Megaphone, Repeat, Users, Sprout, BookOpen } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { cx } from './ui'
import { DEMO } from '../api/client'
import { resetDemo } from '../api/mock'

const FARMER_NAV = [
  { to: '/', label: 'Arazilerim', icon: Map, end: true },
  { to: '/hava', label: 'Hava', icon: CloudSun },
  { to: '/hesapla', label: 'Hesapla', icon: Calculator },
  { to: '/ai', label: 'AI Teşhis', icon: Bot },
  { to: '/danis', label: 'Danış', icon: MessagesSquare },
]
const ENGINEER_NAV = [
  { to: '/', label: 'Harita', icon: Map, end: true },
  { to: '/sorular', label: 'Sorular', icon: MessagesSquare },
  { to: '/uyarilar', label: 'Uyarılar', icon: Megaphone },
  { to: '/ai', label: 'AI Sonuçları', icon: Bot },
  { to: '/topluluk', label: 'Topluluk', icon: Users },
]

export default function Layout() {
  const { user, isEngineer, switchRole, logout } = useAuth()
  const nav = isEngineer ? ENGINEER_NAV : FARMER_NAV
  const navigate = useNavigate()

  const doSwitch = async () => { await switchRole(); navigate('/') }

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-[1500] bg-forest-800 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2.5">
          <Sprout className="size-7 text-soil-100" />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-extrabold leading-tight">SonAI</p>
            <p className="truncate text-sm text-forest-100">{user.fullName} · {isEngineer ? 'Ziraat Mühendisi' : `Çiftçi, ${user.district ?? ''}`}</p>
          </div>
          <NavLink to="/rehber" className="hidden rounded-xl px-3 py-2 font-semibold hover:bg-forest-700 sm:flex sm:items-center sm:gap-1"><BookOpen className="size-5" />Rehber</NavLink>
          <button onClick={doSwitch} title="Demo: rol değiştir"
            className="flex min-h-11 items-center gap-1.5 rounded-xl bg-soil-500 px-3 font-bold text-white hover:bg-soil-600">
            <Repeat className="size-5" /><span className="hidden sm:inline">{isEngineer ? 'Çiftçi görünümü' : 'Mühendis görünümü'}</span><span className="sm:hidden">Rol</span>
          </button>
          <button onClick={logout} className="rounded-xl p-2 hover:bg-forest-700" aria-label="Çıkış"><LogOut className="size-6" /></button>
        </div>
        <nav className="mx-auto hidden max-w-5xl gap-1 px-3 pb-2 md:flex">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cx('flex items-center gap-2 rounded-xl px-3 py-2 font-semibold', isActive ? 'bg-white text-forest-900' : 'hover:bg-forest-700')}>
              <n.icon className="size-5" />{n.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {DEMO && (
        <div className="bg-soil-100 px-4 py-1.5 text-center text-sm font-semibold text-soil-700">
          Önizleme: veriler sadece bu tarayıcıda tutulur, hava ve AI sonuçları örnektir.{' '}
          <button onClick={resetDemo} className="underline">Demo verisini sıfırla</button>
        </div>
      )}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4 md:pb-10">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-[1500] grid grid-cols-5 border-t-2 border-stone-300 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => cx('flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] font-bold', isActive ? 'bg-forest-50 text-forest-900' : 'text-stone-600')}>
            {({ isActive }) => (<><n.icon className={cx('size-6', isActive && 'stroke-[2.5]')} />{n.label}</>)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
