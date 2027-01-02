import { Fragment, useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, Bot, CalendarDays, Landmark, ListChecks, LayoutGrid, Wheat, Calculator, ClipboardList, CloudSun, History, LogOut, FolderTree, Map, Megaphone, MessageCircle, MessagesSquare, Package, Repeat, Satellite, Sprout, UserCheck, Users, Warehouse } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { cx } from './ui'
import { DEMO } from '../api/client'
import { resetDemo } from '../api/mock'
import { ChatProvider, useChat } from '../context/ChatContext'
import LangSwitch from './LangSwitch'
import { calendarApi } from '../api/services'
import { addDays, isoDay, notifyDue, registerSW } from '../lib/reminders'

// mobile: false olanlar telefonda alt menüde değil, özet ekranındaki modüllerde ve yan menüde yer alır.
const FARMER_NAV = [
  { to: '/', label: 'Ana sayfa', icon: LayoutGrid, end: true },
  { to: '/araziler', label: 'Arazilerim', icon: Map },
  { to: '/mesajlar', label: 'Mesajlar', icon: MessageCircle, badge: true },
  { to: '/receteler', label: 'Reçetelerim', icon: ClipboardList },
  { to: '/ai', label: 'Hastalık sor', icon: Bot },
  { to: '/hava', label: 'Hava durumu', icon: CloudSun, mobile: false },
  { to: '/takvim', label: 'Takvim', icon: CalendarDays, mobile: false },
  { to: '/destekler', label: 'Destek ve sigorta', icon: Landmark, mobile: false },
  // Aşağıdakiler yan menüde "Diğer" başlığı altında, telefonda ana sayfadaki "Diğer" düğmesinde.
  { to: '/muhendisler', label: 'Mühendisler', icon: UserCheck, mobile: false, more: true },
  { to: '/mahsuller', label: 'Ekinlerim', icon: Wheat, mobile: false, more: true },
  { to: '/hesapla', label: 'Hesapla', icon: Calculator, mobile: false, more: true },
  { to: '/depo', label: 'Depom', icon: Warehouse, mobile: false, more: true },
  { to: '/topluluk', label: 'Topluluk', icon: Users, mobile: false, more: true },
]
const ENGINEER_NAV = [
  { to: '/', label: 'Özet', icon: LayoutGrid, end: true },
  { to: '/mesajlar', label: 'Mesajlar', icon: MessageCircle, badge: true },
  { to: '/ciftcilerim', label: 'Çiftçilerim', icon: UserCheck, follow: true },
  { to: '/harita', label: 'Harita', icon: Map },
  { to: '/tarla-sagligi', label: 'Tarla sağlığı', icon: Satellite, mobile: false },
  { to: '/receteler', label: 'Reçeteler', icon: ClipboardList },
  { to: '/uygulamalar', label: 'Uygulamalar', icon: ListChecks, mobile: false },
  { to: '/takvim', label: 'Takvim', icon: CalendarDays, mobile: false },
  { to: '/ai', label: 'Teşhisler', icon: Bot, mobile: false },
  { to: '/uyarilar', label: 'Uyarılar', icon: Megaphone, mobile: false },
  { to: '/depo', label: 'Depolar', icon: Warehouse, mobile: false },
  { to: '/katalog', label: 'Kütüphane', icon: Package, mobile: false },
  { to: '/topluluk', label: 'Topluluk', icon: Users, mobile: false },
  { to: '/denetim', label: 'Değişiklik geçmişi', icon: History, mobile: false },
]

const ADMIN_NAV = [
  { to: '/', label: 'Özet', icon: LayoutGrid, end: true },
  { to: '/topluluk', label: 'Forum', icon: MessagesSquare },
  { to: '/yonetim/kategoriler', label: 'Kategoriler', icon: FolderTree },
  { to: '/yonetim/kullanicilar', label: 'Kullanıcılar', icon: Users },
  { to: '/yonetim/destekler', label: 'Destek ve sigorta', icon: Landmark, mobile: false },
]

const Logo = () => (
  <span className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900">
    <span className="grid size-8 place-items-center rounded-lg bg-forest-800 text-white"><Sprout className="size-[18px]" /></span>SonAI
  </span>
)

const Count = ({ n, className }) => (n > 0
  ? <span className={cx('grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-semibold leading-none text-white', className)} aria-label={`${n} okunmamış`}>{n > 99 ? '99+' : n}</span>
  : null)

export default function Layout() {
  return <ChatProvider><Shell /></ChatProvider>
}

function Shell() {
  const { user, isEngineer, isAdmin, switchRole, logout } = useAuth()
  const { unread, followPending } = useChat()
  const { pathname } = useLocation()
  const inThread = /^\/mesajlar\/\d+/.test(pathname)
  const nav = isAdmin ? ADMIN_NAV : isEngineer ? ENGINEER_NAV : FARMER_NAV
  const navigate = useNavigate()
  const roleLabel = isAdmin ? 'Sistem yöneticisi' : isEngineer ? `Ziraat mühendisi${user.companyName ? ` · ${user.companyName}` : ''}` : `Çiftçi${user.district ? ` · ${user.district}` : ''}`
  const doSwitch = async () => { await switchRole(); navigate('/') }
  // Telefon bildirimleri: service worker kaydı ve uygulama açılınca bugünün hatırlatmaları (sunucu bildirimi gelmemişse).
  useEffect(() => {
    registerSW()
    if (isAdmin) return
    calendarApi.list(isoDay(), addDays(isoDay(), 31)).then(notifyDue).catch(() => {})
  }, [user.id, isAdmin])

  return (
    <div className="min-h-full md:pl-60 print:pl-0">
      {/* Masaüstü: yan menü */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col print:hidden border-r border-zinc-200 bg-white px-3 py-4 md:flex">
        <div className="px-2"><Logo /></div>
        <nav className="-mx-1 mt-6 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1">
          {(isAdmin ? nav : [...nav, { to: '/rehber', label: 'Hastalık rehberi', icon: BookOpen, more: !isEngineer }]).map((n, i, arr) => (
            <Fragment key={n.to}>
            {n.more && !arr[i - 1]?.more && <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-zinc-400">Diğer</p>}
            <NavLink to={n.to} end={n.end}
              className={({ isActive }) => cx('flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium',
                isActive ? 'bg-forest-50 text-forest-800' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900')}>
              <n.icon className="size-[18px]" />{n.label}{n.badge && <Count n={unread} className="ml-auto" />}{n.follow && <Count n={followPending} className="ml-auto" />}
            </NavLink>
            </Fragment>
          ))}
        </nav>
        <div className="mt-3 shrink-0 border-t border-zinc-200 pt-3">
          <LangSwitch className="mb-2 px-2" />
          <NavLink to="/profil" className="block rounded-lg px-2 py-1 hover:bg-zinc-50">
            <p className="truncate text-sm font-medium">{user.fullName}</p>
            <p className="truncate text-xs text-zinc-500">{roleLabel}</p>
          </NavLink>
          {!isAdmin && <button onClick={doSwitch} className="mt-3 flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50">
            <Repeat className="size-[18px]" />{isEngineer ? 'Çiftçi görünümü' : 'Mühendis görünümü'}
          </button>}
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
          <LangSwitch compact />
          {!isAdmin && <NavLink to="/rehber" className="grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" aria-label="Hastalık rehberi"><BookOpen className="size-5" /></NavLink>}
          {!isAdmin && <button onClick={doSwitch} className="grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" aria-label="Rolü değiştir" title="Rolü değiştir"><Repeat className="size-5" /></button>}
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
      <nav className={cx('fixed inset-x-0 bottom-0 z-[1500]', isAdmin ? 'grid-cols-4' : 'grid-cols-5', ' border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)] print:hidden md:hidden', inThread ? 'hidden' : 'grid')}>
        {nav.filter((n) => n.mobile !== false).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => cx('flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium', isActive ? 'text-forest-800' : 'text-zinc-500')}>
            <span className="relative"><n.icon className="size-[22px]" />{n.badge && <Count n={unread} className="absolute -right-3 -top-1.5" />}{n.follow && <Count n={followPending} className="absolute -right-3 -top-1.5" />}</span>{n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
