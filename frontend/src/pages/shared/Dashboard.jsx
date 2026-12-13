import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Bot, Calculator, ChevronRight, ClipboardList, CloudSun, Droplets, History, Map, Megaphone, MessagesSquare, Package, Users, Warehouse, Wheat, Wind, MessageCircle, UserCheck, Thermometer, AlertTriangle, Plus } from 'lucide-react'
import { aiApi, alertsApi, chatApi, dashboardApi, fieldsApi, weatherApi } from '../../api/services'
import { useChat } from '../../context/ChatContext'
import { useAuth } from '../../context/AuthContext'
import { ACTIVITY, fmtDate, fmtNum } from '../../constants'
import { Card, Empty, ErrorBox, SectionTitle, Spinner, cx, useLoad } from '../../components/ui'
import AlertList from '../../components/AlertList'
import FieldMap from '../../components/FieldMap'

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

function Modules({ items }) {
  const { unread, followPending } = useChat()
  const badge = { '/mesajlar': unread, '/ciftcilerim': followPending }
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((m) => (
        <Link key={m.to} to={m.to} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 hover:border-zinc-300 hover:bg-zinc-50">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-forest-50 text-forest-800"><m.icon className="size-[18px]" /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{m.label}</span><span className="block truncate text-xs text-zinc-500">{m.sub}</span></span>
          {badge[m.to] > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-red-600 px-1.5 text-[11px] font-semibold text-white" aria-label={`${badge[m.to]} yeni`}>{badge[m.to]}</span>}
        </Link>
      ))}
    </div>
  )
}

/** Özet: bir arazi ve konumunun anlık / bugünkü hava durumu. */
function FieldWeatherCard({ field }) {
  const w = useLoad(() => weatherApi.byField(field.id), [field.id])
  const now = w.data?.nextHours?.[0]
  const t = w.data?.forecast?.[0]
  const warn = (w.data?.warnings ?? []).filter((x) => x.level === 'danger' || x.level === 'warning')
  const spray = w.data?.warnings?.find((x) => x.type === 'spray')
  const place = [field.village, field.district].filter(Boolean).join(', ')
  return (
    <Link to={`/arazi/${field.id}`} className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 hover:border-zinc-300 hover:bg-zinc-50">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{field.name}</p>
          <p className="truncate text-xs text-zinc-500">{[field.crop, `${fmtNum(field.areaDecare)} da`, place].filter(Boolean).join(' · ')}</p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-zinc-400" />
      </div>
      {w.loading ? <p className="mt-3 text-xs text-zinc-500">Hava alınıyor…</p> : !t ? <p className="mt-3 text-xs text-zinc-500">Hava bilgisi alınamadı</p> : (
        <>
          <div className="mt-3 flex items-end gap-3">
            <p className="text-2xl font-semibold tabular-nums">{fmtNum(now?.temp ?? t.tempMax)}°</p>
            <p className="pb-0.5 text-xs text-zinc-500"><Thermometer className="mr-0.5 inline size-3.5" />{fmtNum(t.tempMax)}° / {fmtNum(t.tempMin)}°</p>
          </div>
          <div className="mt-1 flex gap-3 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1"><Droplets className="size-3.5" />{fmtNum(t.precipitation, 1)} mm</span>
            <span className="inline-flex items-center gap-1"><Wind className="size-3.5" />{fmtNum(now?.wind ?? t.windMax)} km/s</span>
            {now && <span>Nem %{fmtNum(now.humidity)}</span>}
          </div>
          {(warn.length > 0 || spray) && (
            <ul className="mt-2 space-y-0.5 text-xs">
              {warn.slice(0, 2).map((x) => <li key={x.type} className={cx('flex items-center gap-1', x.level === 'danger' ? 'text-red-700' : 'text-amber-700')}><AlertTriangle className="size-3.5 shrink-0" /><span className="truncate">{x.title}</span></li>)}
              {spray && <li className={cx('truncate', spray.level === 'ok' ? 'text-forest-800' : 'text-zinc-600')}>{spray.title}</li>}
            </ul>
          )}
        </>
      )}
    </Link>
  )
}

function FarmerDashboard({ d }) {
  const { unread } = useChat()
  const fields = useLoad(fieldsApi.list)
  const alerts = useLoad(alertsApi.active)
  return (
    <>
      <SectionTitle>Modüller</SectionTitle>
      <Modules items={[
        { to: '/araziler', icon: Map, label: 'Arazilerim', sub: 'Sınır çizimi ve alan' },
        { to: '/mesajlar', icon: MessageCircle, label: 'Mesajlar', sub: 'Mühendisle canlı yazışma' },
        { to: '/hava', icon: CloudSun, label: 'Hava durumu', sub: '14 gün + 7 gün tahmin' },
        { to: '/receteler', icon: ClipboardList, label: 'Reçetelerim', sub: 'Uygulama bildir' },
        { to: '/ai', icon: Bot, label: 'Hastalık teşhisi', sub: 'Fotoğrafla sorgula' },
        { to: '/mahsuller', icon: Wheat, label: 'Mahsuller', sub: 'Ekim ve hasat' },
        { to: '/hesapla', icon: Calculator, label: 'Fide ve gübre', sub: 'Hesaplayıcılar' },
        { to: '/depo', icon: Warehouse, label: 'Depo', sub: 'Stok ve son kullanma' },
        { to: '/topluluk', icon: Users, label: 'Topluluk', sub: 'Forum: soru sor, paylaş' },
        { to: '/muhendisler', icon: UserCheck, label: 'Mühendisler', sub: 'Takip et, bağlantı kur' },
        { to: '/rehber', icon: BookOpen, label: 'Hastalık rehberi', sub: 'Belirti ve mücadele' },
      ]} />
      <SectionTitle>Özet</SectionTitle>
      <StatGrid>
        <Stat label="Arazi" value={d.fieldCount} sub={`${fmtNum(d.totalDecare)} dekar`} to="/araziler" />
        <Stat label="Uygulama (30 gün)" value={d.activitiesLast30Days} to="/araziler" />
        <Stat label="Okunmamış mesaj" value={unread} to="/mesajlar" />
        <Stat label="Aktif uyarı" value={d.activeAlerts} />
      </StatGrid>

      <SectionTitle action={<Link to="/hava" className="flex items-center text-sm text-forest-800 hover:underline">7 gün<ChevronRight className="size-4" /></Link>}>Arazilerim ve hava durumu</SectionTitle>
      {fields.loading ? <Spinner /> : fields.data?.length ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {fields.data.map((f) => <FieldWeatherCard key={f.id} field={f} />)}
        </div>
      ) : (
        <Link to="/araziler/yeni" className="flex items-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white p-4 text-sm hover:bg-zinc-50">
          <Plus className="size-5 text-forest-700" /><span><span className="font-medium">İlk arazinizi ekleyin</span><span className="block text-xs text-zinc-500">Arazinin bulunduğu yerin hava durumu burada görünür.</span></span>
        </Link>
      )}

      {alerts.data?.length > 0 && (<><SectionTitle>Mühendis uyarıları</SectionTitle><AlertList alerts={alerts.data.slice(0, 3)} /></>)}

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <Panel title="Son uygulamalar" to="/araziler"><RecentActivities items={d.recentActivities} /></Panel>
        <Panel title="Ürün dağılımı (dekar)"><Bars data={d.decareByCrop} unit="da" /></Panel>
        <Panel title="Uygulama türleri (90 gün)"><Bars data={d.activitiesByType} unit="" label={(k) => ACTIVITY[k]?.label ?? k} /></Panel>
      </div>

    </>
  )
}

function EngineerDashboard({ d }) {
  const fields = useLoad(fieldsApi.list)
  const ai = useLoad(aiApi.list)
  const { unread, socket } = useChat()
  const convs = useLoad(chatApi.conversations)
  const reloadConvs = convs.reload
  useEffect(() => {
    if (!socket) return
    socket.on('message', reloadConvs)
    return () => socket.off('message', reloadConvs)
  }, [socket, reloadConvs])
  return (
    <>
      <SectionTitle>Modüller</SectionTitle>
      <Modules items={[
        { to: '/receteler', icon: ClipboardList, label: 'Reçeteler', sub: 'Yaz, onayla, takip et' },
        { to: '/mesajlar', icon: MessageCircle, label: 'Mesajlar', sub: 'Çiftçilerle canlı yazışma' },
        { to: '/ciftcilerim', icon: UserCheck, label: 'Çiftçilerim', sub: 'Takip istekleri ve bağlantılar' },
        { to: '/harita', icon: Map, label: 'Bölge haritası', sub: 'Bağlı çiftçilerin arazileri' },
        { to: '/ai', icon: Bot, label: 'Teşhisler', sub: 'AI sonuçları' },
        { to: '/uyarilar', icon: Megaphone, label: 'Uyarı yayınla', sub: 'Erken uyarı' },
        { to: '/katalog', icon: Package, label: 'Kütüphane', sub: 'İlaç, etken madde, gübre, tohum' },
        { to: '/mahsuller', icon: Wheat, label: 'Mahsuller', sub: 'Ekili ürünler' },
        { to: '/depo', icon: Warehouse, label: 'Depolar', sub: 'Stok ve SKT' },
        { to: '/topluluk', icon: Users, label: 'Topluluk', sub: 'Forum: soru sor, paylaş' },
        { to: '/muhendisler', icon: UserCheck, label: 'Mühendisler', sub: 'Takip et, bağlantı kur' },
        { to: '/rehber', icon: BookOpen, label: 'Hastalık rehberi', sub: 'Belirti ve mücadele' },
        { to: '/denetim', icon: History, label: 'Değişiklik geçmişi', sub: 'Denetim izi' },
      ]} />
      <SectionTitle>Özet</SectionTitle>
      <StatGrid>
        <Stat label="Çiftçi" value={d.farmerCount} />
        <Stat label="Arazi" value={d.fieldCount} sub={`${fmtNum(d.totalDecare)} dekar`} to="/harita" />
        <Stat label="Okunmamış mesaj" value={unread} to="/mesajlar" />
        <Stat label="Aktif uyarı" value={d.activeAlerts} to="/uyarilar" />
        <Stat label="Teşhis (7 gün)" value={d.aiAnalysesLast7Days} to="/ai" />
        <Stat label="Uygulama (30 gün)" value={d.activitiesLast30Days} />
        <Stat label="Ortalama arazi" value={d.fieldCount ? fmtNum(d.totalDecare / d.fieldCount, 1) : 0} sub="dekar" />
        <Stat label="Ürün çeşidi" value={Object.keys(d.decareByCrop).length} />
      </StatGrid>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <Panel title="Son mesajlar" to="/mesajlar">
          {!convs.data ? <Spinner /> : convs.data.length === 0 ? <p className="text-sm text-zinc-500">Henüz mesaj yok</p> : (
            <ul className="-mx-4 -mb-4 divide-y divide-zinc-100 border-t border-zinc-100">
              {convs.data.slice(0, 4).map((c) => (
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
        <Panel title="Bölge haritası" to="/harita" linkLabel="Büyük harita">
          {fields.data ? <FieldMap fields={fields.data} height="220px" locate={false} /> : <Spinner />}
        </Panel>
        <Panel title="Ürün dağılımı (dekar)"><Bars data={d.decareByCrop} unit="da" /></Panel>
        <Panel title="Uygulama türleri (90 gün)"><Bars data={d.activitiesByType} unit="" label={(k) => ACTIVITY[k]?.label ?? k} /></Panel>
        <Panel title="Son teşhisler" to="/ai">
          {!ai.data?.length ? <p className="text-sm text-zinc-500">Henüz teşhis yok</p> : (
            <ul className="-mx-4 -mb-4 divide-y divide-zinc-100 border-t border-zinc-100">
              {ai.data.slice(0, 4).map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{a.topDiagnosis}</p><p className="truncate text-xs text-zinc-500">{a.farmerName} · {a.crop}</p></div>
                  <span className="text-xs tabular-nums text-zinc-500">%{Math.round(a.confidence * 100)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Son uygulamalar"><RecentActivities items={d.recentActivities} showFarmer /></Panel>
      </div>

    </>
  )
}

export default function Dashboard() {
  const { user, isEngineer } = useAuth()
  const dash = useLoad(dashboardApi.get, [user.id])
  const first = user.fullName.replace(/^Zir\. Müh\. /, '').split(' ')[0]
  const today = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div>
      <div className="mb-5">
        <p className="text-sm text-zinc-500">{today}</p>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">Merhaba, {first}</h1>
      </div>
      <ErrorBox error={dash.error} />
      {dash.loading && !dash.data ? <Spinner /> : dash.data && (isEngineer ? <EngineerDashboard d={dash.data} /> : <FarmerDashboard d={dash.data} />)}
      {dash.data && dash.data.fieldCount === 0 && !isEngineer && <div className="mt-4"><Empty icon={Map} title="Henüz arazi yok">Arazilerim sayfasından haritada ilk arazinizi ekleyin.</Empty></div>}
    </div>
  )
}
