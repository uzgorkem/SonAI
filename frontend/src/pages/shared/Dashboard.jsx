import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Bot, Calculator, ChevronRight, ClipboardList, CloudSun, History, Map, Megaphone, MessageCircle, Package, Plus, UserCheck, Users, Warehouse, Wheat } from 'lucide-react'
import { aiApi, alertsApi, chatApi, dashboardApi, fieldsApi, followsApi, prescriptionsApi } from '../../api/services'
import { MarketPrices, ModuleRow, TodayTasks, UrgentList, WeatherSection, buildUrgent, useFieldWeather } from './dashboardParts'
import { useChat } from '../../context/ChatContext'
import { useAuth } from '../../context/AuthContext'
import { ACTIVITY, fmtDate, fmtNum } from '../../constants'
import { Card, Empty, ErrorBox, SectionTitle, Spinner, cx, useLoad } from '../../components/ui'
import { LOC } from '../../i18n/core'

const Stat = ({ label, value, sub, to }) => {
  const body = (
    <div className="h-full bg-white px-4 py-3.5 transition-colors hover:bg-zinc-50">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-zinc-500">{sub}</p>}
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}
const StatGrid = ({ children }) => (
  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 md:grid-cols-4">{children}</div>
)

/** Yatay çubuk listesi (grafik kütüphanesi olmadan, mobilde okunaklı). */
function Bars({ data, unit, label = (k) => k }) {
  const rows = Object.entries(data ?? {})
  if (!rows.length) return <p className="text-sm text-zinc-500">Veri yok</p>
  const max = Math.max(...rows.map(([, v]) => v))
  return (
    <ul className="space-y-2.5">
      {rows.map(([k, v]) => (
        <li key={k}>
          <div className="flex justify-between text-sm"><span>{label(k)}</span><span className="tabular-nums text-zinc-500">{fmtNum(v)} {unit}</span></div>
          <div className="mt-1 h-1.5 rounded-full bg-zinc-100"><div className="h-1.5 rounded-full bg-forest-700" style={{ width: `${(v / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

const Panel = ({ title, to, linkLabel = 'Tümü', children, className }) => (
  <Card className={cx('flex flex-col', className)}>
    <div className="mb-3 flex items-center justify-between">
      <p className="text-sm font-medium text-zinc-700">{title}</p>
      {to && <Link to={to} className="flex items-center text-sm text-forest-800 hover:underline">{linkLabel}<ChevronRight className="size-4" /></Link>}
    </div>
    {children}
  </Card>
)

function RecentActivities({ items, showFarmer }) {
  if (!items?.length) return <p className="text-sm text-zinc-500">Henüz uygulama kaydı yok</p>
  return (
    <ul className="-mx-4 -mb-4 divide-y divide-zinc-100 border-t border-zinc-100">
      {items.map((a) => (
        <li key={a.id}>
          <Link to={`/arazi/${a.fieldId}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-zinc-50">
            <span className="size-2 shrink-0 rounded-full bg-forest-700" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{ACTIVITY[a.type]?.label}{a.product && <span className="font-normal text-zinc-500"> · {a.product}</span>}</p>
              <p className="truncate text-xs text-zinc-500">{showFarmer ? `${a.farmerName} · ` : ''}{a.fieldName}</p>
            </div>
            <span className="shrink-0 text-xs text-zinc-500">{fmtDate(a.date)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Okunmamış / cevap bekleyen sohbetler. */
function ConversationsPanel({ title, onlyUnread }) {
  const { socket } = useChat()
  const convs = useLoad(chatApi.conversations)
  const reload = convs.reload
  useEffect(() => {
    if (!socket) return
    socket.on('message', reload); socket.on('read', reload)
    return () => { socket.off('message', reload); socket.off('read', reload) }
  }, [socket, reload])
  const list = (convs.data ?? []).filter((c) => !onlyUnread || c.unreadCount > 0)
  return (
    <Panel title={title} to="/mesajlar">
      {!convs.data ? <Spinner /> : list.length === 0 ? <p className="text-sm text-zinc-500">{onlyUnread ? 'Cevap bekleyen mesaj yok' : 'Henüz mesaj yok'}</p> : (
        <ul className="-mx-4 -mb-4 divide-y divide-zinc-100 border-t border-zinc-100">
          {list.slice(0, 4).map((c) => (
            <li key={c.id}><Link to={`/mesajlar/${c.id}`} className="flex items-center gap-2 px-4 py-2.5 hover:bg-zinc-50">
              <span className="min-w-0 flex-1">
                <span className={cx('block truncate text-sm', c.unreadCount ? 'font-semibold' : 'font-medium')}>{c.otherName}</span>
                <span className="block truncate text-xs text-zinc-500">{c.lastMessagePreview ?? 'Yeni sohbet'}</span>
              </span>
              {c.unreadCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1.5 text-[11px] font-semibold text-white">{c.unreadCount}</span>}
            </Link></li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

const FARMER_MODULES = [
  { to: '/araziler', icon: Map, label: 'Arazilerim' },
  { to: '/mesajlar', icon: MessageCircle, label: 'Mesajlar' },
  { to: '/hava', icon: CloudSun, label: 'Hava' },
  { to: '/receteler', icon: ClipboardList, label: 'Reçeteler' },
  { to: '/ai', icon: Bot, label: 'Teşhis' },
  { to: '/mahsuller', icon: Wheat, label: 'Mahsuller' },
  { to: '/hesapla', icon: Calculator, label: 'Hesapla' },
  { to: '/depo', icon: Warehouse, label: 'Depo' },
  { to: '/topluluk', icon: Users, label: 'Topluluk' },
  { to: '/muhendisler', icon: UserCheck, label: 'Mühendisler' },
  { to: '/rehber', icon: BookOpen, label: 'Rehber' },
]
const ENGINEER_MODULES = [
  { to: '/mesajlar', icon: MessageCircle, label: 'Mesajlar' },
  { to: '/ciftcilerim', icon: UserCheck, label: 'Çiftçilerim' },
  { to: '/harita', icon: Map, label: 'Harita' },
  { to: '/receteler', icon: ClipboardList, label: 'Reçeteler' },
  { to: '/ai', icon: Bot, label: 'Teşhisler' },
  { to: '/uyarilar', icon: Megaphone, label: 'Uyarı yayınla' },
  { to: '/depo', icon: Warehouse, label: 'Depolar' },
  { to: '/katalog', icon: Package, label: 'Kütüphane' },
  { to: '/mahsuller', icon: Wheat, label: 'Mahsuller' },
  { to: '/topluluk', icon: Users, label: 'Topluluk' },
  { to: '/rehber', icon: BookOpen, label: 'Rehber' },
  { to: '/denetim', icon: History, label: 'Geçmiş' },
]

/**
 * Çiftçi özeti, önem sırasıyla: 1) acil uyarılar 2) hava durumu ve grafik 3) okunmamış mühendis mesajları
 * 4) özet sayılar 5) modüller 6) bugünün işleri (en altta).
 */
function FarmerDashboard({ d }) {
  const { user } = useAuth()
  const { unread, followPending } = useChat()
  const fields = useLoad(fieldsApi.list)
  const alerts = useLoad(alertsApi.active)
  const rx = useLoad(() => prescriptionsApi.list())
  const wx = useFieldWeather(fields.data)
  const urgent = buildUrgent({ fields: fields.data ?? [], weather: wx.map, alerts: alerts.data ?? [], rx: rx.data ?? [] })
  return (
    <>
      <UrgentList items={urgent} />
      {fields.data?.length === 0 ? (
        <Link to="/araziler/yeni" className="mb-6 flex items-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white p-4 text-sm hover:bg-zinc-50">
          <Plus className="size-5 text-forest-700" /><span><span className="font-medium">İlk arazinizi ekleyin</span><span className="block text-xs text-zinc-500">Arazinin bulunduğu yerin hava durumu ve uyarıları burada görünür.</span></span>
        </Link>
      ) : <WeatherSection fields={fields.data} weather={wx.map} loading={!fields.data || wx.loading} title="Hava durumu" />}
      {unread > 0 && <div className="mb-6"><ConversationsPanel title={`Mühendisten okunmamış mesaj (${unread})`} onlyUnread /></div>}
      <MarketPrices defaultCity={user.city} />

      <SectionTitle>Özet</SectionTitle>
      <StatGrid>
        <Stat label="Arazi" value={d.fieldCount} sub={`${fmtNum(d.totalDecare)} dekar`} to="/araziler" />
        <Stat label="Uygulama (30 gün)" value={d.activitiesLast30Days} to="/araziler" />
        <Stat label="Okunmamış mesaj" value={unread} to="/mesajlar" />
        <Stat label="Aktif uyarı" value={d.activeAlerts} />
      </StatGrid>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Panel title="Son uygulamalar" to="/araziler"><RecentActivities items={d.recentActivities} /></Panel>
        <Panel title="Ürün dağılımı (dekar)"><Bars data={d.decareByCrop} unit="da" /></Panel>
      </div>
      <ModuleRow items={FARMER_MODULES} badges={{ '/mesajlar': unread, '/muhendisler': followPending }} />
      {fields.data && !wx.loading && <div className="mt-6"><TodayTasks fields={fields.data} weather={wx.map} rx={rx.data ?? []} /></div>}
    </>
  )
}

/** Mühendis: reçete durumu (onay bekleyen, uygulanmamış, süresi dolan). */
function RxStatusPanel({ rx }) {
  const draft = rx.filter((p) => p.status === 'Taslak')
  const open = rx.filter((p) => (p.status === 'Onaylandi' || p.status === 'KismenUygulandi'))
  const notApplied = open.filter((p) => !p.applications?.length)
  const expiring = open.filter((p) => { const n = Math.round((new Date(p.validUntil) - new Date(new Date().toISOString().slice(0, 10))) / 86400000); return n >= 0 && n <= 3 })
  const rows = [...expiring.map((p) => ({ p, tag: 'Süresi doluyor', cls: 'bg-red-50 text-red-800' })),
    ...notApplied.filter((p) => !expiring.includes(p)).map((p) => ({ p, tag: 'Uygulanmadı', cls: 'bg-amber-50 text-amber-900' })),
    ...draft.map((p) => ({ p, tag: 'Onay bekliyor', cls: 'bg-zinc-100 text-zinc-700' }))]
  return (
    <Panel title="Reçete durumu" to="/receteler">
      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
        {[['Onay bekleyen', draft.length], ['Uygulanmayan', notApplied.length], ['Süresi dolan (3 gün)', expiring.length]].map(([l, v]) => (
          <div key={l} className="rounded-lg bg-zinc-50 py-2"><p className="text-xl font-semibold tabular-nums">{v}</p><p className="text-[11px] text-zinc-500">{l}</p></div>
        ))}
      </div>
      {rows.length === 0 ? <p className="text-sm text-zinc-500">Bekleyen reçete yok</p> : (
        <ul className="-mx-4 -mb-4 divide-y divide-zinc-100 border-t border-zinc-100">
          {rows.slice(0, 4).map(({ p, tag, cls }) => (
            <li key={p.id}><Link to={`/receteler/${p.id}`} className="flex items-center gap-2 px-4 py-2.5 hover:bg-zinc-50">
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{p.farmerName} · {p.fieldName}</span><span className="block truncate text-xs text-zinc-500">{p.target || p.crop} · son gün {fmtDate(p.validUntil)}</span></span>
              <span className={cx('shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium', cls)}>{tag}</span>
            </Link></li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function FollowRequestsPanel() {
  const { followVersion } = useChat()
  const reqs = useLoad(() => followsApi.mine('Bekliyor'), [followVersion])
  const list = reqs.data ?? []
  return (
    <Panel title={`Takip istekleri${list.length ? ` (${list.length})` : ''}`} to="/ciftcilerim">
      {!reqs.data ? <Spinner /> : list.length === 0 ? <p className="text-sm text-zinc-500">Bekleyen istek yok</p> : (
        <ul className="-mx-4 -mb-4 divide-y divide-zinc-100 border-t border-zinc-100">
          {list.slice(0, 4).map((f) => (
            <li key={f.id}><Link to="/ciftcilerim" className="flex items-center gap-2 px-4 py-2.5 hover:bg-zinc-50">
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{f.farmerName}</span><span className="block truncate text-xs text-zinc-500">{[f.farmerDistrict, f.note && `“${f.note}”`].filter(Boolean).join(' · ')}</span></span>
              <span className="shrink-0 text-xs font-medium text-forest-800">Yanıtla</span>
            </Link></li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/**
 * Mühendis özeti: 1) acil uyarılar 2) riskli araziler ve hava 3) takip istekleri ve cevap bekleyen mesajlar
 * 4) reçete durumu 5) son teşhisler 6) istatistikler ve modüller (altta).
 */
function EngineerDashboard({ d }) {
  const { user } = useAuth()
  const fields = useLoad(fieldsApi.list)
  const ai = useLoad(aiApi.list)
  const rx = useLoad(() => prescriptionsApi.list())
  const alerts = useLoad(alertsApi.active)
  const { unread, followPending } = useChat()
  const wx = useFieldWeather(fields.data)
  const urgent = buildUrgent({ fields: fields.data ?? [], weather: wx.map, alerts: (alerts.data ?? []).filter((a) => a.severity === 'Kritik'), rx: rx.data ?? [], engineer: true })
  return (
    <>
      <UrgentList items={urgent} />
      {fields.data?.length === 0
        ? <div className="mb-6"><Empty icon={UserCheck} title="Henüz bağlı çiftçiniz yok">Çiftçiler sizi takip edip siz onayladığınızda arazileri ve hava riskleri burada görünür. <Link to="/ciftcilerim" className="font-medium text-forest-800 underline">Çiftçilerim</Link></Empty></div>
        : <WeatherSection fields={fields.data} weather={wx.map} loading={!fields.data || wx.loading} engineer title="Riskli araziler ve hava durumu" />}
      <div className="grid gap-3 md:grid-cols-2">
        <FollowRequestsPanel />
        <ConversationsPanel title={`Cevap bekleyen mesajlar${unread ? ` (${unread})` : ''}`} onlyUnread />
        {rx.data ? <RxStatusPanel rx={rx.data} /> : <Panel title="Reçete durumu"><Spinner /></Panel>}
        <Panel title="Son teşhisler" to="/ai">
          {!ai.data?.length ? <p className="text-sm text-zinc-500">Henüz teşhis yok</p> : (
            <ul className="-mx-4 -mb-4 divide-y divide-zinc-100 border-t border-zinc-100">
              {ai.data.slice(0, 4).map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{a.topDiagnosis}</p><p className="truncate text-xs text-zinc-500">{a.farmerName} · {a.crop}{a.fieldName ? ` · ${a.fieldName}` : ''}</p></div>
                  <span className="text-xs tabular-nums text-zinc-500">%{Math.round(a.confidence * 100)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-6"><MarketPrices defaultCity={user.city} /></div>
      <SectionTitle>İstatistikler</SectionTitle>
      <StatGrid>
        <Stat label="Bağlı çiftçi" value={d.farmerCount} to="/ciftcilerim" />
        <Stat label="Arazi" value={d.fieldCount} sub={`${fmtNum(d.totalDecare)} dekar`} to="/harita" />
        <Stat label="Teşhis (7 gün)" value={d.aiAnalysesLast7Days} to="/ai" />
        <Stat label="Uygulama (30 gün)" value={d.activitiesLast30Days} />
      </StatGrid>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Panel title="Ürün dağılımı (dekar)"><Bars data={d.decareByCrop} unit="da" /></Panel>
        <Panel title="Son uygulamalar"><RecentActivities items={d.recentActivities} showFarmer /></Panel>
      </div>
      <ModuleRow items={ENGINEER_MODULES} badges={{ '/mesajlar': unread, '/ciftcilerim': followPending }} />
    </>
  )
}

export default function Dashboard() {
  const { user, isEngineer } = useAuth()
  const dash = useLoad(dashboardApi.get, [user.id])
  const first = user.fullName.replace(/^Zir\. Müh\. /, '').split(' ')[0]
  const today = new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div>
      <div className="mb-5">
        <p className="text-sm text-zinc-500">{today}</p>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">Merhaba, {first}</h1>
      </div>
      <ErrorBox error={dash.error} />
      {dash.loading && !dash.data ? <Spinner /> : dash.data && (isEngineer ? <EngineerDashboard d={dash.data} /> : <FarmerDashboard d={dash.data} />)}
    </div>
  )
}
