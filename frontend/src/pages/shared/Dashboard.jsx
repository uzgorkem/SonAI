import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Bot, ListChecks, ChevronRight, ClipboardList, History, Map, Megaphone, MessageCircle, Package, UserCheck, Users, Warehouse, Wheat } from 'lucide-react'
import { aiApi, alertsApi, chatApi, dashboardApi, fieldsApi, followsApi, prescriptionsApi, usersApi } from '../../api/services'
import FieldMap from '../../components/FieldMap'
import FarmerHome from './FarmerHome'
import { MarketPrices, ModuleRow, UrgentList, WeatherSection, buildUrgent, useFieldWeather } from './dashboardParts'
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

const ENGINEER_MODULES = [
  { to: '/mesajlar', icon: MessageCircle, label: 'Mesajlar' },
  { to: '/ciftcilerim', icon: UserCheck, label: 'Çiftçilerim' },
  { to: '/harita', icon: Map, label: 'Harita' },
  { to: '/receteler', icon: ClipboardList, label: 'Reçeteler' },
  { to: '/uygulamalar', icon: ListChecks, label: 'Uygulamalar' },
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

/** Mühendis: çiftçilerin kaydettiği, henüz Görüldü/Onaylandı işaretlenmemiş uygulamalar. */
function AwaitingReviewPanel({ d }) {
  const list = d.awaitingReview ?? []
  return (
    <Panel title={`Onay bekleyen uygulamalar${d.awaitingReviewCount ? ` (${d.awaitingReviewCount})` : ''}`} to="/uygulamalar">
      {list.length === 0 ? <p className="text-sm text-zinc-500">Bekleyen uygulama yok</p> : (
        <ul className="-mx-4 -mb-4 divide-y divide-zinc-100 border-t border-zinc-100">
          {list.map((a) => (
            <li key={a.id}><Link to={`/uygulamalar?arazi=${a.fieldId}`} className="flex items-center gap-2 px-4 py-2.5 hover:bg-zinc-50">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{ACTIVITY[a.type]?.label}{a.product && <span className="font-normal text-zinc-500"> · {a.product}</span>}</span>
                <span className="block truncate text-xs text-zinc-500">{a.farmerName} · {a.fieldName} · {fmtDate(a.date)}</span>
              </span>
              <span className="shrink-0 text-xs font-medium text-forest-800">İncele</span>
            </Link></li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/** Mühendis: bağlı çiftçiler ve arazilerinin küçük haritası. */
function MyFarmersPanel({ fields }) {
  const farmers = useLoad(usersApi.farmers)
  return (
    <Panel title={`Çiftçilerim${farmers.data ? ` (${farmers.data.length})` : ''}`} to="/ciftcilerim">
      {!farmers.data ? <Spinner /> : farmers.data.length === 0 ? <p className="text-sm text-zinc-500">Henüz bağlı çiftçi yok</p> : (
        <div className="grid gap-3 md:grid-cols-2">
          <ul className="-mx-4 divide-y divide-zinc-100 border-y border-zinc-100 md:mx-0 md:rounded-lg md:border">
            {farmers.data.slice(0, 5).map((f) => (
              <li key={f.id}><Link to={`/uygulamalar?ciftci=${f.id}`} className="flex items-center gap-2 px-4 py-2.5 hover:bg-zinc-50">
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{f.fullName}</span><span className="block truncate text-xs text-zinc-500">{[f.district, `${f.fieldCount} arazi`, f.crops?.join(', ')].filter(Boolean).join(' · ')}</span></span>
                <ChevronRight className="size-4 text-zinc-400" />
              </Link></li>
            ))}
          </ul>
          <Link to="/harita" aria-label="Haritayı aç" className="block"><FieldMap fields={fields ?? []} height="220px" locate={false} /></Link>
        </div>
      )}
    </Panel>
  )
}

/**
 * Mühendis özeti (önem sırası): 1) acil uyarılar 2) bekleyen işler (takip istekleri, cevap bekleyen mesajlar,
 * onay bekleyen uygulamalar) 3) riskli araziler ve hava 4) reçete durumu 5) çiftçilerim + mini harita
 * 6) son teşhisler 7) istatistikler ve hal fiyatları 8) tüm modüller.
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

      <SectionTitle>Bekleyen işler</SectionTitle>
      <div className="grid gap-3 md:grid-cols-3">
        <FollowRequestsPanel />
        <ConversationsPanel title={`Cevap bekleyen mesajlar${unread ? ` (${unread})` : ''}`} onlyUnread />
        <AwaitingReviewPanel d={d} />
      </div>

      <div className="mt-6">
        {fields.data?.length === 0
          ? <Empty icon={UserCheck} title="Henüz bağlı çiftçiniz yok">Çiftçiler sizi takip edip siz onayladığınızda arazileri ve hava riskleri burada görünür. <Link to="/ciftcilerim" className="font-medium text-forest-800 underline">Çiftçilerim</Link></Empty>
          : <WeatherSection fields={fields.data} weather={wx.map} loading={!fields.data || wx.loading} engineer title="Riskli araziler ve hava durumu" />}
      </div>

      <div className="grid gap-3">
        {rx.data ? <RxStatusPanel rx={rx.data} /> : <Panel title="Reçete durumu"><Spinner /></Panel>}
        <MyFarmersPanel fields={fields.data} />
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

      <SectionTitle>İstatistikler</SectionTitle>
      <StatGrid>
        <Stat label="Bağlı çiftçi" value={d.farmerCount} to="/ciftcilerim" />
        <Stat label="Arazi" value={d.fieldCount} sub={`${fmtNum(d.totalDecare)} dönüm`} to="/harita" />
        <Stat label="Teşhis (7 gün)" value={d.aiAnalysesLast7Days} to="/ai" />
        <Stat label="Uygulama (30 gün)" value={d.activitiesLast30Days} to="/uygulamalar" />
      </StatGrid>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Panel title="Ürün dağılımı (dönüm)"><Bars data={d.decareByCrop} unit="da" /></Panel>
        <Panel title="Son uygulamalar" to="/uygulamalar"><RecentActivities items={d.recentActivities} showFarmer /></Panel>
      </div>
      <div className="mt-6"><MarketPrices defaultCity={user.city} /></div>
      <ModuleRow title="Tüm modüller" items={ENGINEER_MODULES} badges={{ '/mesajlar': unread, '/ciftcilerim': followPending, '/uygulamalar': d.awaitingReviewCount }} />
    </>
  )
}

export default function Dashboard() {
  const { user, isEngineer } = useAuth()
  const dash = useLoad(() => (isEngineer ? dashboardApi.get() : Promise.resolve(null)), [user.id, isEngineer])
  const first = user.fullName.replace(/^Zir\. Müh\. /, '').split(' ')[0]
  const today = new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div>
      <div className="mb-5">
        <p className={cx('text-zinc-500', isEngineer ? 'text-sm' : 'text-base')}>{today}</p>
        <h1 className={cx('font-semibold tracking-tight', isEngineer ? 'text-xl md:text-2xl' : 'text-2xl md:text-3xl')}>Merhaba, {first}</h1>
      </div>
      {isEngineer ? (
        <>
          <ErrorBox error={dash.error} />
          {dash.loading && !dash.data ? <Spinner /> : dash.data && <EngineerDashboard d={dash.data} />}
        </>
      ) : <FarmerHome />}
    </div>
  )
}
