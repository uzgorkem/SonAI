// Çiftçi ana ekranı: ilk kez açan biri her şeyi tek yerde, sade bir dille görsün ve buradan iş yapabilsin.
// Kurallar: büyük yazı ve düğmeler, simge + kısa söz, teknik terim yok, her kartta tek bir belirgin işlem.
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen, CalendarDays, Calculator, Camera, Landmark, ShieldCheck, ChevronRight, ClipboardCheck, ClipboardList, Cloud, CloudRain, CloudSun, LayoutGrid,
  Map, MessageCircle, Plus, X, Snowflake, Sun, Tag, UserCheck, Users, Warehouse, Wheat, Wind,
} from 'lucide-react'
import { alertsApi, calendarApi, chatApi, dashboardApi, fieldsApi, followsApi, prescriptionsApi } from '../../api/services'
import { addDays, isoDay, whenText } from '../../lib/reminders'
import { kindOf } from '../plan/planBits'
import { useAuth } from '../../context/AuthContext'
import { useChat } from '../../context/ChatContext'
import { ACTIVITY, REVIEW, fmtDate, fmtNum } from '../../constants'
import { Button, Sheet, Spinner, Textarea, cx, useLoad, useToast } from '../../components/ui'
import { LOC } from '../../i18n/core'
import { FrostList, MarketPrices, buildUrgent, useDismissed, useFieldWeather } from './dashboardParts'
import ActivityForm from '../../components/ActivityForm'

const r0 = (n) => Math.round(n)

/** Günün havası için tek simge ve tek cümle. */
function dayLook(d) {
  if (!d) return { icon: CloudSun, text: '' }
  if (d.tempMin <= 0 && d.precipitation >= 1) return { icon: Snowflake, text: 'Kar ya da buz olabilir' }
  if (d.precipitation >= 5) return { icon: CloudRain, text: 'Yağmurlu' }
  if (d.precipitation >= 1) return { icon: CloudRain, text: 'Hafif yağmur' }
  if (d.windMax >= 40) return { icon: Wind, text: 'Rüzgarlı' }
  if (d.humidityMean >= 80) return { icon: Cloud, text: 'Bulutlu' }
  return { icon: Sun, text: 'Açık hava' }
}

/** Bugünün havası: büyük sıcaklık, tek cümle, önümüzdeki günler küçük. */
function WeatherHero({ fields, weather, loading }) {
  const [sel, setSel] = useState(0)
  const list = fields.filter((f) => weather[f.id])
  const f = list[Math.min(sel, list.length - 1)]
  const w = f && weather[f.id]
  if (loading) return <div className="rounded-2xl bg-white p-6 ring-1 ring-zinc-200"><Spinner label="Hava durumu yükleniyor…" /></div>
  if (!w) return null
  const days = w.forecast.slice(0, 6)
  const today = days[0]
  const look = dayLook(today)
  const notes = []
  if (today.tempMin <= 0) notes.push(`Gece don var (${r0(today.tempMin)}°). Fidelerinizi koruyun.`)
  if (today.precipitation >= 5) notes.push('Bugün ilaç ve gübre atmayın, yağmur yıkar.')
  const spray = w.warnings?.find((x) => x.type === 'spray')
  if (spray?.level === 'ok' && !notes.length) notes.push('Bugün ilaçlama için uygun saatler var.')
  return (
    <section className="rounded-2xl bg-gradient-to-br from-sky-50 to-white p-5 ring-1 ring-sky-100" aria-label="Bugünün havası">
      {list.length > 1 && (
        <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {list.map((x, i) => (
            <button key={x.id} type="button" onClick={() => setSel(i)}
              className={cx('shrink-0 rounded-full px-3 py-1.5 text-sm font-medium', i === sel ? 'bg-sky-800 text-white' : 'bg-white text-zinc-700 ring-1 ring-zinc-200')}>{x.name}</button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-4">
        <look.icon className="size-16 shrink-0 text-sky-700" strokeWidth={1.5} />
        <div className="min-w-0">
          <p className="text-5xl font-semibold tabular-nums tracking-tight">{r0(today.tempMax)}°</p>
          <p className="text-base text-zinc-600">{look.text} · gece {r0(today.tempMin)}°</p>
        </div>
      </div>
      {notes.map((n) => <p key={n} className="mt-3 rounded-xl bg-white px-3 py-2 text-base font-medium text-zinc-900 ring-1 ring-sky-100">{n}</p>)}
      <ul className="mt-4 grid grid-cols-5 gap-1 text-center">
        {days.slice(1).map((d) => {
          const L = dayLook(d)
          return (
            <li key={d.date} className="rounded-xl bg-white/70 py-2">
              <p className="text-xs font-medium text-zinc-500">{new Date(d.date).toLocaleDateString(LOC(), { weekday: 'short' })}</p>
              <L.icon className="mx-auto my-1 size-6 text-sky-700" strokeWidth={1.75} />
              <p className="text-sm font-semibold tabular-nums">{r0(d.tempMax)}°<span className="font-normal text-zinc-500"> {r0(d.tempMin)}°</span></p>
            </li>
          )
        })}
      </ul>
      <Link to="/hava" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-sky-800">Ayrıntılı hava durumu<ChevronRight className="size-4" /></Link>
    </section>
  )
}

/** "Dikkat": en önemli 3 uyarı, sade bir dille, varsa tek düğmeyle. */
function Attention({ items: raw, first }) {
  const [all, setAll] = useState(false)
  const { visible, dismiss } = useDismissed()
  const items = visible(raw)
  if (!items.length) return null
  const shown = all ? items : items.slice(0, 3)
  return (
    <section className={first ? 'mb-6' : 'mt-6'} aria-label="Dikkat">
      <h2 className="mb-2 text-lg font-semibold">Dikkat edin</h2>
      <ul className="space-y-2">
        {shown.map((u) => (
          <li key={u.key} className={cx('flex gap-3 rounded-2xl p-4', u.level === 'danger' ? 'bg-red-50 ring-1 ring-red-200' : 'bg-amber-50 ring-1 ring-amber-200')}>
            <u.icon className={cx('mt-0.5 size-7 shrink-0', u.level === 'danger' ? 'text-red-700' : 'text-amber-700')} />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold">{u.title}</p>
              <p className="mt-0.5 text-[15px] leading-snug text-zinc-700">{u.text}</p>
              {u.to && <Link to={u.to} className="mt-2 inline-flex h-10 items-center gap-1 rounded-xl bg-white px-4 text-sm font-semibold text-zinc-900 ring-1 ring-zinc-300">Aç<ChevronRight className="size-4" /></Link>}
            </div>
            <button type="button" onClick={() => dismiss(u)} aria-label="Uyarıyı kapat" title="Kapat" className="-m-1 grid size-10 shrink-0 place-items-center rounded-xl text-zinc-700 hover:bg-black/5"><X className="size-6" /></button>
          </li>
        ))}
      </ul>
      {items.length > 3 && (
        <button type="button" onClick={() => setAll(!all)} className="mt-2 h-10 text-sm font-medium text-zinc-600">{all ? 'Daha az göster' : `${items.length - 3} uyarı daha göster`}</button>
      )}
    </section>
  )
}

const Tile = ({ icon: Icon, label, sub, to, onClick, tone = 'forest', badge }) => {
  const toneCls = { forest: 'bg-forest-50 text-forest-800', sky: 'bg-sky-50 text-sky-800', amber: 'bg-amber-50 text-amber-800', rose: 'bg-rose-50 text-rose-800', zinc: 'bg-zinc-100 text-zinc-700' }[tone]
  const body = (
    <>
      <span className={cx('relative grid size-14 place-items-center rounded-2xl', toneCls)}>
        <Icon className="size-7" strokeWidth={1.75} />
        {badge > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-red-600 px-1 text-xs font-bold text-white" aria-label={`${badge} yeni`}>{badge}</span>}
      </span>
      <span className="mt-2 block text-base font-semibold leading-tight text-zinc-900">{label}</span>
      {sub && <span className="mt-0.5 block text-[13px] leading-snug text-zinc-500">{sub}</span>}
    </>
  )
  const cls = 'flex min-h-36 flex-col items-start rounded-2xl bg-white p-4 text-left ring-1 ring-zinc-200 transition hover:ring-forest-700 active:scale-[.98]'
  return to ? <Link to={to} className={cls}>{body}</Link> : <button type="button" onClick={onClick} className={cls}>{body}</button>
}

/** Yapılan işi kaydet: arazi → ne yaptınız → ürün/miktar → ne zaman (ortak form). */
function QuickLog({ open, onClose, fields, preset }) {
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const save = async ({ fieldId, ...dto }) => {
    setSaving(true)
    try { const r = await fieldsApi.addActivity(fieldId, dto); toast(r.message || 'Kaydedildi.'); onClose() }
    catch (e) { toast(e.message, 'error') } finally { setSaving(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} title="Yaptığım işi kaydet">
      {open && <ActivityForm key={preset ?? 'all'} fields={fields} fieldId={preset ?? undefined} onSubmit={save} saving={saving} />}
    </Sheet>
  )
}

/** Mühendise hızlı mesaj: yaz ve gönder; bağlı mühendis yoksa mühendis bulmaya yönlendir. */
function QuickMessage({ open, onClose }) {
  const toast = useToast()
  const links = useLoad(() => (open ? followsApi.mine('Onaylandi') : Promise.resolve(null)), [open])
  const engineers = links.data ?? []
  const [to, setTo] = useState(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const eng = engineers.find((e) => e.engineerId === to) ?? engineers[0]
  const send = async () => {
    setSending(true)
    try {
      const c = await chatApi.open(eng.engineerId)
      await chatApi.send(c.id, { text: text.trim(), refType: null, refId: null })
      toast('Mesajınız gönderildi.'); setText(''); onClose()
    } catch (e) { toast(e.message, 'error') } finally { setSending(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} title="Mühendisime yaz">
      {links.loading || !links.data ? <Spinner /> : engineers.length === 0 ? (
        <div className="space-y-3 text-base">
          <p>Henüz bağlı bir ziraat mühendisiniz yok. Önce bir mühendis seçin, o onaylayınca buradan yazabilirsiniz.</p>
          <Link to="/muhendisler" onClick={onClose} className="flex h-14 items-center justify-center rounded-xl bg-forest-800 text-lg font-semibold text-white">Mühendis bul</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {engineers.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {engineers.map((e) => (
                <button key={e.engineerId} type="button" onClick={() => setTo(e.engineerId)}
                  className={cx('h-12 rounded-xl px-4 text-base font-medium ring-1', eng.engineerId === e.engineerId ? 'bg-forest-800 text-white ring-forest-800' : 'bg-white ring-zinc-300')}>{e.engineerName}</button>
              ))}
            </div>
          )}
          {engineers.length === 1 && <p className="text-base">Kime: <span className="font-semibold">{eng.engineerName}</span></p>}
          <Textarea label="Mesajınız" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Örn. Buğdayda sararma var, bakabilir misiniz?" />
          <Button className="h-14 w-full text-lg" loading={sending} disabled={!text.trim()} onClick={send}>Gönder</Button>
          <p className="text-center text-sm text-zinc-500">Fotoğraf göndermek için <Link to="/mesajlar" onClick={onClose} className="font-medium text-forest-800 underline">Mesajlar</Link> sayfasını açın.</p>
        </div>
      )}
    </Sheet>
  )
}

const ALL_MODULES = [
  { to: '/araziler', icon: Map, label: 'Arazilerim' },
  { to: '/mesajlar', icon: MessageCircle, label: 'Mesajlar' },
  { to: '/receteler', icon: ClipboardList, label: 'Reçetelerim' },
  { to: '/ai', icon: Camera, label: 'Hastalık sor' },
  { to: '/hava', icon: CloudSun, label: 'Hava durumu' },
  { to: '/takvim', icon: CalendarDays, label: 'Takvim ve hatırlatıcılar' },
  { to: '/destekler', icon: Landmark, label: 'Destek ve hibeler' },
  { to: '/sigorta', icon: ShieldCheck, label: 'Tarım sigortası (TARSİM)' },
  { to: '/muhendisler', icon: UserCheck, label: 'Mühendisler' },
  { to: '/mahsuller', icon: Wheat, label: 'Ekinlerim' },
  { to: '/hesapla', icon: Calculator, label: 'Gübre ve ilaç hesapla' },
  { to: '/depo', icon: Warehouse, label: 'Depom' },
  { to: '/topluluk', icon: Users, label: 'Topluluk (forum)' },
  { to: '/rehber', icon: BookOpen, label: 'Hastalık rehberi' },
  { to: '/profil', icon: LayoutGrid, label: 'Hesabım' },
]

/** Mühendisten gelen okunmamış mesajlar. */
function EngineerMessages() {
  const { unread } = useChat()
  const convs = useLoad(chatApi.conversations, [unread])
  const list = (convs.data ?? []).filter((c) => c.unreadCount > 0)
  if (!list.length) return null
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold">Mühendisten mesaj var</h2>
      <ul className="space-y-2">
        {list.slice(0, 3).map((c) => (
          <li key={c.id}>
            <Link to={`/mesajlar/${c.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-2 ring-sky-200">
              <MessageCircle className="size-7 shrink-0 text-sky-800" />
              <span className="min-w-0 flex-1"><span className="block truncate text-base font-bold">{c.otherName}</span><span className="block truncate text-[15px] text-zinc-700">{c.lastMessagePreview ?? 'Yeni mesaj'}</span></span>
              <span className="grid h-7 min-w-7 place-items-center rounded-full bg-red-600 px-2 text-sm font-bold text-white">{c.unreadCount}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Son yapılan uygulamalar (tüm araziler). */
function RecentApplications() {
  const dash = useLoad(dashboardApi.get)
  const list = dash.data?.recentActivities ?? []
  if (!list.length) return null
  return (
    <div className="mt-3 rounded-2xl bg-white ring-1 ring-zinc-200">
      <p className="px-4 pt-3 text-base font-semibold">Son yaptıklarım</p>
      <ul className="divide-y divide-zinc-100">
        {list.slice(0, 5).map((a) => (
          <li key={a.id}><Link to={`/arazi/${a.fieldId}`} className="flex items-center gap-3 px-4 py-3">
            <span className="size-3 shrink-0 rounded-full" style={{ background: ACTIVITY[a.type]?.color }} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{ACTIVITY[a.type]?.label}{a.product && <span className="font-normal text-zinc-700"> · {a.product}</span>}</span>
              <span className="block truncate text-sm text-zinc-600">{a.fieldName}{a.reviewStatus && ` · ${REVIEW[a.reviewStatus].label}`}</span>
            </span>
            <span className="shrink-0 text-sm text-zinc-600">{fmtDate(a.date)}</span>
          </Link></li>
        ))}
      </ul>
    </div>
  )
}

/** Yapılacaklar: uygulanacak reçeteler, sade dille ve "Yaptım" düğmesiyle. */
function ToDo({ rx }) {
  const list = rx.filter((p) => (p.status === 'Onaylandi' || p.status === 'KismenUygulandi'))
    .sort((a, b) => a.validUntil.localeCompare(b.validUntil))
  if (!list.length) return null
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold">Yapmanız gerekenler</h2>
      <ul className="space-y-2">
        {list.slice(0, 4).map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-zinc-200">
            <ClipboardList className="size-7 shrink-0 text-forest-700" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold">{p.fieldName}: {p.target || p.crop} için ilaç/gübre</p>
              <p className="text-sm text-zinc-600">Mühendisiniz yazdı. En geç {fmtDate(p.validUntil)} tarihine kadar uygulayın.</p>
            </div>
            <Link to={`/receteler/${p.id}`} className="flex h-11 shrink-0 items-center rounded-xl bg-forest-800 px-4 text-sm font-semibold text-white">Gör</Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Yaklaşan işler: takvimden önümüzdeki 2 hafta (iş, reçete, destek, sigorta). */
function Upcoming({ events }) {
  const today = isoDay()
  const list = events.filter((e) => !e.done && e.date >= today && e.date <= addDays(today, 14) && e.kind !== 'Recete')
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Yaklaşan işler</h2>
        <Link to="/takvim" className="flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-forest-800 ring-1 ring-zinc-300"><CalendarDays className="size-4" />Takvim</Link>
      </div>
      {list.length === 0 ? (
        <Link to="/takvim" className="block rounded-2xl bg-white p-4 text-base text-zinc-600 ring-1 ring-zinc-200">Önümüzdeki 2 haftada planlı bir iş yok. <span className="font-semibold text-forest-800">Ekim, gübre ya da ilaç için hatırlatıcı ekleyin.</span></Link>
      ) : (
        <ul className="divide-y divide-zinc-100 rounded-2xl bg-white ring-1 ring-zinc-200">
          {list.slice(0, 5).map((e) => {
            const k = kindOf(e)
            return (
              <li key={e.key}><Link to={e.kind === 'Gorev' ? '/takvim' : e.link ?? '/takvim'} className="flex items-center gap-3 px-4 py-3">
                <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', k.soft)}><k.icon className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{e.title}</span>
                  <span className="block truncate text-sm text-zinc-600">{[e.kind === 'Gorev' ? e.fieldName : k.label, fmtDate(e.date)].filter(Boolean).join(' · ')}</span>
                </span>
                <span className={cx('shrink-0 text-sm font-semibold', e.date <= addDays(today, 1) ? 'text-red-700' : 'text-zinc-700')}>{whenText(e.date)}</span>
              </Link></li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** Arazilerim: her arazi bir kart, bugünkü hava ve "İş kaydet" düğmesi. */
function MyFields({ fields, weather, onLog }) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Arazilerim</h2>
        <Link to="/araziler/yeni" className="flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-forest-800 ring-1 ring-zinc-300"><Plus className="size-4" />Arazi ekle</Link>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {fields.map((f) => {
          const d = weather[f.id]?.forecast?.[0]
          const L = dayLook(d)
          const warn = weather[f.id]?.warnings?.some((x) => x.level === 'danger')
          return (
            <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-zinc-200">
              <Link to={`/arazi/${f.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <span className={cx('grid size-12 shrink-0 place-items-center rounded-xl', warn ? 'bg-red-50 text-red-700' : 'bg-sky-50 text-sky-700')}>
                  {d ? <span className="text-center leading-none"><L.icon className="mx-auto size-5" /><span className="text-xs font-semibold">{r0(d.tempMax)}°</span></span> : <Map className="size-6" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold">{f.name}</span>
                  <span className="block truncate text-sm text-zinc-500">{[f.crop, f.areaDecare && `${fmtNum(f.areaDecare)} dönüm`].filter(Boolean).join(' · ')}</span>
                </span>
              </Link>
              <button type="button" onClick={() => onLog(f.id)} className="h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-forest-800 ring-1 ring-zinc-300">İş kaydet</button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function FarmerHome() {
  const { unread } = useChat()
  const { user } = useAuth()
  const fields = useLoad(fieldsApi.list)
  const rx = useLoad(() => prescriptionsApi.list())
  const alerts = useLoad(alertsApi.active)
  const cal = useLoad(() => calendarApi.list(addDays(isoDay(), -14), addDays(isoDay(), 45)))
  const wx = useFieldWeather(fields.data)
  const [log, setLog] = useState({ open: false, preset: null })
  const [msg, setMsg] = useState(false)
  const list = fields.data ?? []
  const urgent = useMemo(() => buildUrgent({ fields: list, weather: wx.map, alerts: alerts.data ?? [], rx: rx.data ?? [], calendar: cal.data ?? [] }), [list, wx.map, alerts.data, rx.data, cal.data])
  const activeRx = (rx.data ?? []).filter((p) => p.status === 'Onaylandi' || p.status === 'KismenUygulandi').length

  if (fields.loading && !fields.data) return <Spinner />
  if (!list.length) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center ring-1 ring-zinc-200">
        <Map className="mx-auto size-12 text-forest-700" strokeWidth={1.5} />
        <p className="mt-3 text-xl font-semibold">İlk arazinizi ekleyin</p>
        <p className="mt-1 text-base text-zinc-600">Araziniz eklenince hava durumu, uyarılar ve mühendis önerileri burada görünür.</p>
        <Link to="/araziler/yeni" className="mt-5 inline-flex h-14 items-center gap-2 rounded-xl bg-forest-800 px-6 text-lg font-semibold text-white"><Plus className="size-5" />Arazi ekle</Link>
      </div>
    )
  }
  return (
    <div className="text-[15px]">
      <Attention items={urgent} first />
      <WeatherHero fields={list} weather={wx.map} loading={wx.loading} />
      {!wx.loading && <FrostList fields={list} weather={wx.map} big />}

      <section className="mt-6" aria-label="Ne yapmak istiyorsunuz?">
        <h2 className="mb-2 text-lg font-semibold">Ne yapmak istiyorsunuz?</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          <Tile icon={ClipboardCheck} label="Yaptığım işi kaydet" sub="İlaç, gübre, sulama, hasat" onClick={() => setLog({ open: true, preset: null })} />
          <Tile icon={MessageCircle} label="Mühendisime yaz" sub="Soru sorun, fotoğraf atın" tone="sky" onClick={() => setMsg(true)} badge={unread} />
          <Tile icon={Camera} label="Hastalık mı var?" sub="Fotoğraf çekin, ne olduğunu söyleyelim" tone="rose" to="/ai" />
          <Tile icon={ClipboardList} label="Reçetelerim" sub="Mühendisin yazdığı ilaç ve gübreler" tone="amber" to="/receteler" badge={activeRx} />
          <Tile icon={Map} label="Arazilerim" sub="Tarlalarım, bahçelerim" to="/araziler" />
          <Tile icon={CloudSun} label="Hava durumu" sub="7 günlük, don ve yağmur" tone="sky" to="/hava" />
          <Tile icon={CalendarDays} label="Takvim" sub="Ekim, gübre, ilaç hatırlatıcıları" tone="forest" to="/takvim" />
          <Tile icon={Landmark} label="Destek ve sigorta" sub="Hibe tarihleri, TARSİM" tone="sky" to="/destekler" />
          <Tile icon={Tag} label="Hal fiyatları" sub="Bugün sebze meyve kaç para" tone="amber" onClick={() => document.getElementById('hal')?.scrollIntoView({ behavior: 'smooth' })} />
          <Tile icon={LayoutGrid} label="Diğer" sub="Forum, hesaplama, depo, rehber…" tone="zinc" onClick={() => document.getElementById('moduller')?.scrollIntoView({ behavior: 'smooth' })} />
        </div>
      </section>

      <EngineerMessages />
      {rx.data && <ToDo rx={rx.data} />}
      {cal.data && <Upcoming events={cal.data} />}
      <MyFields fields={list} weather={wx.map} onLog={(id) => setLog({ open: true, preset: id })} />
      <RecentApplications />
      <div id="hal" className="mt-6 scroll-mt-4"><MarketPrices defaultCity={user.city} /></div>

      <section id="moduller" className="mt-8 scroll-mt-4" aria-label="Tüm modüller">
        <h2 className="mb-2 text-lg font-semibold">Tüm modüller</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {ALL_MODULES.map((m) => (
            <Link key={m.to} to={m.to} className="flex min-h-16 items-center gap-3 rounded-xl bg-white px-3 text-base font-medium ring-1 ring-zinc-200 hover:ring-forest-700">
              <m.icon className="size-6 shrink-0 text-forest-800" />{m.label}
            </Link>
          ))}
        </div>
      </section>

      <QuickLog open={log.open} preset={log.preset} fields={list} onClose={() => setLog({ open: false, preset: null })} />
      <QuickMessage open={msg} onClose={() => setMsg(false)} />
    </div>
  )
}
