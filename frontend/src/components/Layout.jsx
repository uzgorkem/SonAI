import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BookOpen, Bot, LayoutGrid, Wheat, Calculator, ClipboardList, CloudSun, History, LogOut, Map, Megaphone, MessagesSquare, Package, Repeat, Sprout, Users, Warehouse } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { cx } from './ui'
import { DEMO } from '../api/client'
import { resetDemo } from '../api/mock'

// mobile: false olanlar telefonda alt menüde değil, özet ekranındaki modüllerde ve yan menüde yer alır.
const FARMER_NAV = [
  { to: '/', label: 'Özet', icon: LayoutGrid, end: true },
  { to: '/araziler', label: 'Araziler', icon: Map },
  { to: '/mahsuller', label: 'Mahsuller', icon: Wheat, mobile: false },
  { to: '/receteler', label: 'Reçeteler', icon: ClipboardList },
  { to: '/depo', label: 'Depo', icon: Warehouse, mobile: false },
  { to: '/hava', label: 'Hava', icon: CloudSun, mobile: false },
  { to: '/hesapla', label: 'Hesapla', icon: Calculator, mobile: false },
  { to: '/ai', label: 'Teşhis', icon: Bot },
  { to: '/danis', label: 'Danış', icon: MessagesSquare },
]
const ENGINEER_NAV = [
  { to: '/', label: 'Özet', icon: LayoutGrid, end: true },
  { to: '/harita', label: 'Harita', icon: Map },
  { to: '/receteler', label: 'Reçeteler', icon: ClipboardList },
  { to: '/katalog', label: 'Kütüphane', icon: Package, mobile: false },
  { to: '/depo', label: 'Depolar', icon: Warehouse, mobile: false },
  { to: '/denetim', label: 'Değişiklik geçmişi', icon: History, mobile: false },
  { to: '/sorular', label: 'Sorular', icon: MessagesSquare },
  { to: '/uyarilar', label: 'Uyarılar', icon: Megaphone, mobile: false },
  { to: '/ai', label: 'Teşhisler', icon: Bot, mobile: false },
  { to: '/topluluk', label: 'Topluluk', icon: Users },
]

const Logo = () => (
  <span className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900">
    <span className="grid size-8 place-items-center rounded-lg bg-forest-800 text-white"><Sprout className="size-[18px]" /></span>SonAI
  </span>
)

export default function Layout() {
  const { user, isEngineer, switchRole, logout } = useAuth()
  const nav = isEngineer ? ENGINEER_NAV : FARMER_NAV
  const navigate = useNavigate()
  const roleLabel = isEngineer ? `Ziraat mühendisi${user.companyName ? ` · ${user.companyName}` : ''}` : `Çiftçi${user.district ? ` · ${user.district}` : ''}`
  const doSwitch = async () => { await switchRole(); navigate('/') }

  return (
    <div className="min-h-full md:pl-60 print:pl-0">
      {/* Masaüstü: yan menü */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col print:hidden border-r border-zinc-200 bg-white px-3 py-4 md:flex">
        <div className="px-2"><Logo /></div>
        <nav className="mt-6 space-y-0.5">
          {[...nav, { to: '/rehber', label: 'Hastalık rehberi', icon: BookOpen }].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cx('flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium',
                isActive ? 'bg-forest-50 text-forest-800' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900')}>
              <n.icon className="size-[18px]" />{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-zinc-200 pt-3">
          <NavLink to="/profil" className="block rounded-lg px-2 py-1 hover:bg-zinc-50">
            <p className="truncate text-sm font-medium">{user.fullName}</p>
            <p className="truncate text-xs text-zinc-500">{roleLabel}</p>
          </NavLink>
          <button onClick={doSwitch} className="mt-3 flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50">
            <Repeat className="size-[18px]" />{isEngineer ? 'Çiftçi görünümü' : 'Mühendis görünümü'}
          </button>
          <button onClick={logout} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50">
            <LogOut className="size-[18px]" />Çıkış
          </button>
        </div>
      </aside>

      {/* Mobil: üst çubuk */}
      <header className="sticky top-0 z-[1500] flex h-14 print:hidden items-center gap-2 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur md:hidden">
        <Logo />
        <NavLink to="/profil" className="ml-1 truncate text-xs text-zinc-500">{roleLabel}</NavLink>
        <div className="ml-auto flex items-center">
          <NavLink to="/rehber" className="grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" aria-label="Hastalık rehberi"><BookOpen className="size-5" /></NavLink>
          <button onClick={doSwitch} className="grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" aria-label="Rolü değiştir" title="Rolü değiştir"><Repeat className="size-5" /></button>
          <button onClick={logout} className="grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" aria-label="Çıkış"><LogOut className="size-5" /></button>
        </div>
      </header>

      {DEMO && (
        <div className="border-b border-zinc-200 bg-white px-4 py-2 text-center text-xs text-zinc-500 print:hidden">
          Önizleme: veriler bu tarayıcıda tutulur, hava ve teşhis sonuçları örnektir. <button onClick={resetDemo} className="font-medium text-zinc-700 underline">Sıfırla</button>
        </div>
      )}

      <main className="mx-auto w-full max-w-4xl px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">
        <Outlet />
      </main>

      {/* Mobil: alt menü */}
      <nav className="fixed inset-x-0 bottom-0 z-[1500] grid grid-cols-5 print:hidden border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {nav.filter((n) => n.mobile !== false).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => cx('flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium', isActive ? 'text-forest-800' : 'text-zinc-500')}>
            <n.icon className="size-[22px]" />{n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
