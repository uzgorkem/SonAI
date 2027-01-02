import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { X, AlertTriangle, CalendarClock, ChevronRight, ClipboardList, CloudRain, Droplets, Landmark, Megaphone, ShieldAlert, ShieldCheck, Snowflake, SprayCan, Wind } from 'lucide-react'
import { marketApi, weatherApi } from '../../api/services'
import { fmtDate, fmtNum } from '../../constants'
import { Spinner, cx } from '../../components/ui'
import { LOC, t } from '../../i18n/core'

const todayIso = () => new Date().toISOString().slice(0, 10)
const daysTo = (d) => Math.round((new Date(d) - new Date(todayIso())) / 86400000)

/** Her arazinin hava raporunu paralel çeker (en çok `limit` arazi). */
export function useFieldWeather(fields, limit = 12) {
  const [state, setState] = useState({ map: {}, loading: true })
  const ids = (fields ?? []).slice(0, limit).map((f) => f.id).join(',')
  useEffect(() => {
    if (!fields) return
    let live = true
    const list = fields.slice(0, limit)
    if (!list.length) { setState({ map: {}, loading: false }); return }
    Promise.all(list.map((f) => weatherApi.byField(f.id).then((w) => [f.id, w]).catch(() => [f.id, null])))
      .then((rows) => { if (live) setState({ map: Object.fromEntries(rows), loading: false }) })
    return () => { live = false }
  }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  return state
}

const DISMISS_KEY = 'sonai.dismissed'
const readDismissed = () => { try { return JSON.parse(localStorage.getItem(DISMISS_KEY)) ?? {} } catch { return {} } }
/** Kapatılan uyarılar: anahtar + metin; içerik değişince uyarı yeniden görünür. 30 günden eskiler silinir. */
export function useDismissed() {
  const [map, setMap] = useState(readDismissed)
  const id = (u) => `${u.key}|${u.title}|${u.text}`
  const dismiss = (u) => {
    const now = Date.now()
    const next = Object.fromEntries(Object.entries({ ...readDismissed(), [id(u)]: now }).filter(([, t]) => now - t < 30 * 86400000))
    try { localStorage.setItem(DISMISS_KEY, JSON.stringify(next)) } catch { /* yok */ }
    setMap(next)
  }
  return { visible: (list) => list.filter((u) => !map[id(u)]), dismiss }
}

/** Don riski: önümüzdeki 7 günde gece sıcaklığı 2°C ve altına inen araziler (en soğuk gün ve derece). */
export function FrostList({ fields, weather, engineer = false, big = false }) {
  const rows = (fields ?? []).map((f) => {
    const days = (weather[f.id]?.forecast ?? []).filter((d) => d.tempMin <= 2)
    if (!days.length) return null
    const worst = days.reduce((a, b) => (b.tempMin < a.tempMin ? b : a))
    return { f, worst, count: days.length }
  }).filter(Boolean).sort((a, b) => a.worst.tempMin - b.worst.tempMin)
  if (!rows.length) return null
  return (
    <section className="mt-6" aria-label="Don riski olan araziler">
      <h2 className={cx('mb-2 flex items-center gap-1.5 font-semibold text-sky-900', big ? 'text-lg' : 'text-sm')}><Snowflake className={big ? 'size-5' : 'size-4'} />Don riski olan araziler ({rows.length})</h2>
      <ul className="divide-y divide-sky-100 overflow-hidden rounded-xl border-2 border-sky-200 bg-sky-50">
        {rows.map(({ f, worst, count }) => (
          <li key={f.id}><Link to={`/arazi/${f.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sky-100">
            <span className={cx('grid shrink-0 place-items-center rounded-lg font-bold tabular-nums', worst.tempMin <= -2 ? 'bg-sky-900 text-white' : 'bg-white text-sky-900 ring-1 ring-sky-300', big ? 'size-14 text-lg' : 'size-11 text-base')}>{Math.round(worst.tempMin)}°</span>
            <span className="min-w-0 flex-1">
              <span className={cx('block truncate font-semibold text-zinc-900', big ? 'text-base' : 'text-sm')}>{f.name}{engineer && f.farmerName && <span className="font-normal text-zinc-600"> · {f.farmerName}</span>}</span>
              <span className={cx('block truncate text-zinc-700', big ? 'text-sm' : 'text-xs')}>{[f.crop, `${count} gece don riski`, `en soğuk ${new Date(worst.date).toLocaleDateString(LOC(), { day: 'numeric', month: 'short', weekday: 'short' })}`].filter(Boolean).join(' · ')}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-sky-700" />
          </Link></li>
        ))}
      </ul>
    </section>
  )
}

const RANK = { danger: 0, warning: 1 }
const ICON = { frost: Snowflake, rain: CloudRain, wind: Wind, spray: SprayCan, alert: Megaphone, phi: ShieldAlert, rx: ClipboardList }

/**
 * Acil uyarılar: hava (don, fırtına, yoğun yağış), mühendis uyarıları (Kritik/Uyarı),
 * hasat yasağı (PHI), yeni ya da süresi dolmak üzere olan reçeteler. Yalnızca gerçekten olanlar döner.
 */
export function buildUrgent({ fields = [], weather = {}, alerts = [], rx = [], calendar = [], engineer = false }) {
  const out = []
  // Hava: aynı uyarı türünü arazilerde birleştir.
  const byType = {}
  for (const f of fields) {
    for (const w of weather[f.id]?.warnings ?? []) {
      if (!(w.level in RANK) || w.type === 'spray') continue
      const k = `${w.type}|${w.level}`
      ;(byType[k] ??= { w, fields: [] }).fields.push(f)
    }
  }
  for (const { w, fields: fs } of Object.values(byType)) {
    out.push({
      key: `w-${w.type}-${w.level}`, level: w.level, icon: ICON[w.type] ?? AlertTriangle, title: w.title,
      text: `${fs.length > 3 ? `${fs.length} arazi` : fs.map((f) => engineer ? `${f.name} (${f.farmerName})` : f.name).join(', ')}: ${t(w.message)}`,
      to: fs.length === 1 ? `/arazi/${fs[0].id}` : engineer ? '/harita' : '/hava',
    })
  }
  for (const a of alerts.filter((x) => x.severity !== 'Bilgi')) {
    out.push({ key: `a-${a.id}`, level: a.severity === 'Kritik' ? 'danger' : 'warning', icon: Megaphone, title: a.title, text: a.message, to: engineer ? '/uyarilar' : null })
  }
  const active = rx.filter((p) => p.status === 'Onaylandi' || p.status === 'KismenUygulandi')
  for (const p of rx.filter((x) => x.safeHarvestDate && daysTo(x.safeHarvestDate) >= 0)) {
    out.push({ key: `phi-${p.id}`, level: 'warning', icon: ShieldAlert, title: `Hasat yasağı: ${p.fieldName}`, text: `İlaç bekleme süresi ${fmtDate(p.safeHarvestDate)} tarihine kadar sürüyor; bu tarihten önce hasat yapılmamalı.`, to: `/receteler/${p.id}` })
  }
  if (!engineer) {
    for (const p of active.filter((x) => !x.applications?.length && daysTo(x.createdAt) >= -7)) {
      out.push({ key: `new-${p.id}`, level: 'warning', icon: ClipboardList, title: `Yeni reçete: ${p.target || p.crop}`, text: `${p.fieldName} için ${p.createdByName} reçete yazdı. Son uygulama günü ${fmtDate(p.validUntil)}.`, to: `/receteler/${p.id}` })
    }
  }
  for (const p of active.filter((x) => { const d = daysTo(x.validUntil); return d >= 0 && d <= 3 })) {
    out.push({ key: `exp-${p.id}`, level: 'danger', icon: ClipboardList, title: `Reçetenin süresi doluyor: ${p.fieldName}`, text: `${engineer ? `${p.farmerName} · ` : ''}${fmtNum(p.remainingAreaDecare)} da uygulanmadı, son gün ${fmtDate(p.validUntil)}.`, to: `/receteler/${p.id}` })
  }
  // Takvim: bugün/yarın yapılacak ya da tarihi geçen işler, yaklaşan son başvuru günleri ve biten sigorta poliçeleri.
  if (!engineer) {
    for (const e of calendar.filter((x) => !x.done)) {
      const n = daysTo(e.date)
      if (e.kind === 'Gorev' && n >= -7 && n <= 1) {
        out.push({ key: `cal-${e.key}`, level: n < 0 ? 'danger' : 'warning', icon: CalendarClock, title: n < 0 ? `Yapılmadı: ${e.title}` : `${n === 0 ? 'Bugün' : 'Yarın'}: ${e.title}`,
          text: [e.fieldName, n < 0 ? `${fmtDate(e.date)} için planlamıştınız. Yaptıysanız takvimde işaretleyin.` : e.text].filter(Boolean).join(' · '), to: '/takvim' })
      } else if (['Destek', 'Hibe', 'Sigorta'].includes(e.kind) && e.title.startsWith('Son başvuru') && n >= 0 && n <= 14) {
        out.push({ key: `cal-${e.key}`, level: n <= 7 ? 'danger' : 'warning', icon: Landmark, title: `${e.title}`, text: `${n === 0 ? 'Bugün son gün' : `${n} gün kaldı`} (${fmtDate(e.date)}). ${e.text ?? ''}`.trim(), to: e.link })
      } else if (e.kind === 'Police' && n >= 0 && n <= 30) {
        out.push({ key: `cal-${e.key}`, level: n <= 7 ? 'danger' : 'warning', icon: ShieldCheck, title: e.title, text: `${n} gün sonra (${fmtDate(e.date)}) bitiyor. ${e.text ?? ''}`.trim(), to: '/sigorta' })
      }
    }
  }
  // Aynı reçete hem yeni hem süresi dolan ise yalnızca süresi dolan kalsın.
  const exp = new Set(out.filter((x) => x.key.startsWith('exp-')).map((x) => x.key.slice(4)))
  return out.filter((x) => !(x.key.startsWith('new-') && exp.has(x.key.slice(4)))).sort((a, b) => RANK[a.level] - RANK[b.level])
}

export function UrgentList({ items: all }) {
  const { visible, dismiss } = useDismissed()
  const items = visible(all)
  if (!items.length) return null
  return (
    <section aria-label="Acil uyarılar" className="mb-6">
      <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-red-700"><AlertTriangle className="size-4" />Acil uyarılar ({items.length})</h2>
      <ul className="space-y-2">
        {items.slice(0, 6).map((u) => {
          const body = (
            <>
              <u.icon className={cx('mt-0.5 size-5 shrink-0', u.level === 'danger' ? 'text-red-700' : 'text-amber-700')} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-medium">{u.title}<span className={cx('rounded px-1.5 text-[11px] font-semibold', u.level === 'danger' ? 'bg-red-700 text-white' : 'bg-amber-200 text-amber-950')}>{u.level === 'danger' ? 'Kritik' : 'Uyarı'}</span></span>
                <span className="mt-0.5 block text-sm text-zinc-700">{u.text}</span>
              </span>
              {u.to && <ChevronRight className="mt-0.5 size-4 shrink-0 text-zinc-400" />}
            </>
          )
          const cls = cx('flex min-w-0 flex-1 gap-3 px-4 py-3', u.to && 'hover:brightness-[.98]')
          return (
            <li key={u.key} className={cx('flex items-start rounded-xl border-l-4', u.level === 'danger' ? 'border-red-700 bg-red-50' : 'border-amber-500 bg-amber-50')}>
              {u.to ? <Link to={u.to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}
              <button type="button" onClick={() => dismiss(u)} aria-label="Uyarıyı kapat" title="Kapat" className="m-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-zinc-600 hover:bg-black/5"><X className="size-5" /></button>
            </li>
          )
        })}
      </ul>
      {items.length > 6 && <p className="mt-1 text-xs text-zinc-500">+{items.length - 6} uyarı daha</p>}
    </section>
  )
}

const dd = (d) => new Date(d).toLocaleDateString(LOC(), { day: '2-digit', month: '2-digit' })
const wd = (d, i) => (i === 0 ? t('Bugün') : new Date(d).toLocaleDateString(LOC(), { weekday: 'short' }))

/** 7 günlük sıcaklık grafiği (tek eksen: °C). Yağış ve rüzgâr gün şeridinde sayı olarak. */
function TempChart({ w }) {
  const data = w.forecast.map((d, i) => ({ label: wd(d.date, i), date: dd(d.date), max: d.tempMax, min: d.tempMin }))
  return (
    <div className="h-48" role="img" aria-label={`7 günlük sıcaklık: ${data.map((d) => `${d.label} ${fmtNum(d.max)}/${fmtNum(d.min)}`).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="#f4f4f5" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#71717a' }} tickLine={false} axisLine={{ stroke: '#e4e4e7' }} />
          <YAxis tick={{ fontSize: 12, fill: '#71717a' }} unit="°" tickLine={false} axisLine={false} />
          <Tooltip formatter={(v, n) => [`${fmtNum(v, 1)}°C`, n]} labelFormatter={(l, p) => `${l} · ${p?.[0]?.payload?.date ?? ''}`} />
          <Legend wrapperStyle={{ fontSize: 12 }} iconType="plainline" />
          <ReferenceLine y={0} stroke="#0369a1" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="max" name="En yüksek" stroke="#18181b" strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 5 }} isAnimationActive={false} />
          <Line type="monotone" dataKey="min" name="En düşük" stroke="#186a3b" strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 5 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Hava durumu: arazi seçici + 7 gün şeridi + sıcaklık grafiği + arazi kartları. */
export function WeatherSection({ fields, weather, loading, engineer = false, title = 'Hava durumu' }) {
  // Mühendiste riskli araziler önce.
  const ordered = useMemo(() => {
    const risk = (f) => Math.min(...(weather[f.id]?.warnings ?? []).filter((x) => x.type !== 'spray').map((x) => RANK[x.level] ?? 9), 9)
    return [...(fields ?? [])].filter((f) => weather[f.id] !== undefined || loading).sort((a, b) => risk(a) - risk(b))
  }, [fields, weather, loading])
  const [sel, setSel] = useState(null)
  const cur = ordered.find((f) => f.id === sel) ?? ordered[0]
  const w = cur && weather[cur.id]
  if (loading) return <Spinner label="Hava durumu alınıyor…" />
  if (!ordered.length) return null
  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-500">{title}</h2>
        <Link to={engineer ? '/harita' : '/hava'} className="flex items-center text-sm text-forest-800 hover:underline">{engineer ? 'Harita' : 'Ayrıntılı'}<ChevronRight className="size-4" /></Link>
      </div>
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {ordered.length > 1 && (
          <div className="flex gap-1 overflow-x-auto border-b border-zinc-100 p-2" role="tablist" aria-label="Arazi seç">
            {ordered.slice(0, 12).map((f) => {
              const bad = (weather[f.id]?.warnings ?? []).some((x) => x.type !== 'spray' && x.level in RANK)
              return (
                <button key={f.id} role="tab" aria-selected={cur?.id === f.id} onClick={() => setSel(f.id)}
                  className={cx('inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm', cur?.id === f.id ? 'bg-forest-50 font-medium text-forest-800' : 'text-zinc-600 hover:bg-zinc-50')}>
                  {bad && <AlertTriangle className="size-3.5 text-amber-600" aria-label="Riskli" />}{f.name}{engineer && <span className="text-xs text-zinc-400">· {f.farmerName}</span>}
                </button>
              )
            })}
          </div>
        )}
        {!w ? <p className="p-4 text-sm text-zinc-500">Bu arazi için hava bilgisi alınamadı.</p> : (
          <div className="p-4">
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
              <p className="text-3xl font-semibold tabular-nums">{fmtNum(w.nextHours?.[0]?.temp ?? w.forecast[0].tempMax)}°</p>
              <div className="pb-1 text-sm text-zinc-500">
                <p className="font-medium text-zinc-800">{cur.name}<span className="font-normal text-zinc-500"> · {[cur.crop, cur.village || cur.district].filter(Boolean).join(' · ')}</span></p>
                <p className="flex flex-wrap gap-x-3">
                  <span>Bugün {fmtNum(w.forecast[0].tempMax)}° / {fmtNum(w.forecast[0].tempMin)}°</span>
                  <span className="inline-flex items-center gap-1"><Droplets className="size-3.5" />{fmtNum(w.forecast[0].precipitation, 1)} mm</span>
                  <span className="inline-flex items-center gap-1"><Wind className="size-3.5" />{fmtNum(w.nextHours?.[0]?.wind ?? w.forecast[0].windMax)} km/s</span>
                </p>
              </div>
            </div>
            <div className="mt-3"><TempChart w={w} /></div>
            <div className="-mx-4 mt-2 overflow-x-auto border-t border-zinc-100 px-4 pt-2">
              <div className="grid min-w-[480px] grid-cols-7 text-center text-xs text-zinc-500">
                {w.forecast.map((d, i) => (
                  <div key={d.date}>
                    <p className={cx('font-medium', i === 0 && 'text-forest-800')}>{wd(d.date, i)}</p>
                    <p className="mt-0.5 flex items-center justify-center gap-0.5" title="Yağış (mm)"><Droplets className="size-3" />{fmtNum(d.precipitation, 1)} mm</p>
                    <p className="flex items-center justify-center gap-0.5" title="Rüzgâr (km/s)"><Wind className="size-3" />{fmtNum(d.windMax)} km/s</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

/** Bugünün işleri (çiftçi): uygulanacak reçeteler + ilaçlamaya uygun saatler. */
export function TodayTasks({ fields, weather, rx }) {
  const todo = rx.filter((p) => (p.status === 'Onaylandi' || p.status === 'KismenUygulandi') && daysTo(p.validUntil) >= 0)
    .sort((a, b) => a.validUntil.localeCompare(b.validUntil))
  const spray = fields.map((f) => ({ f, s: weather[f.id]?.warnings?.find((x) => x.type === 'spray') })).filter((x) => x.s)
  if (!todo.length && !spray.length) return null
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-sm font-semibold text-zinc-500">Bugünün işleri</h2>
      <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {todo.map((p) => (
          <li key={p.id}><Link to={`/receteler/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-50">
            <ClipboardList className="size-5 shrink-0 text-forest-700" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">Reçeteyi uygula: {p.target || p.crop}</span>
              <span className="block truncate text-xs text-zinc-500">{p.fieldName} · {fmtNum(p.remainingAreaDecare)} da kaldı · son gün {fmtDate(p.validUntil)}</span>
            </span>
            <span className="shrink-0 text-xs font-medium text-forest-800">Bildir</span>
          </Link></li>
        ))}
        {spray.map(({ f, s }) => (
          <li key={`s${f.id}`} className="flex items-center gap-3 px-4 py-3">
            <SprayCan className={cx('size-5 shrink-0', s.level === 'ok' ? 'text-forest-700' : 'text-zinc-400')} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{f.name}: {s.title}</span>
              <span className="block text-xs text-zinc-500">{s.message}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Modüller: altta, küçük simge satırı. */
export function ModuleRow({ items, badges = {}, title = 'Modüller' }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 text-sm font-semibold text-zinc-500">{title}</h2>
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-6 lg:grid-cols-7">
        {items.map((m) => (
          <Link key={m.to} to={m.to} className="relative flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-center hover:bg-white">
            <span className="grid size-10 place-items-center rounded-xl border border-zinc-200 bg-white text-forest-800"><m.icon className="size-5" /></span>
            <span className="text-[11px] font-medium leading-tight text-zinc-700">{m.label}</span>
            {badges[m.to] > 0 && <span className="absolute right-[calc(50%-1.6rem)] top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white" aria-label={`${badges[m.to]} yeni`}>{badges[m.to]}</span>}
          </Link>
        ))}
      </div>
    </section>
  )
}

/** Hal fiyatları: kaynağı olan il seçilir, en son bülten gösterilir (kaynak ve tarih her zaman yazılır). */
export function MarketPrices({ defaultCity }) {
  const [sources, setSources] = useState(null)
  const [city, setCity] = useState(null)
  const [rep, setRep] = useState({ loading: true })
  const [type, setType] = useState('Tümü')
  const [q, setQ] = useState('')
  const [all, setAll] = useState(false)
  useEffect(() => {
    marketApi.sources().then((s) => {
      setSources(s)
      const pick = s.find((x) => x.cityName.toLocaleLowerCase('tr') === (defaultCity ?? '').toLocaleLowerCase('tr')) ?? s[0]
      setCity(pick?.cityCode ?? null)
      if (!pick) setRep({ loading: false })
    }).catch(() => { setSources([]); setRep({ loading: false }) })
  }, [defaultCity])
  useEffect(() => {
    if (!city) return
    let live = true
    setRep({ loading: true })
    marketApi.latest(city).then((d) => live && setRep({ data: d })).catch((e) => live && setRep({ error: e.message }))
    return () => { live = false }
  }, [city])
  if (sources && !sources.length) return null
  const d = rep.data
  const ORDER = ['Sebze', 'Meyve', 'İthal']
  const types = d ? ['Tümü', ...[...new Set(d.items.map((i) => i.type))].sort((a, b) => (ORDER.indexOf(a) + 1 || 9) - (ORDER.indexOf(b) + 1 || 9))] : []
  // Kaynak I/İ harflerini karışık kullanır; arama ı/i farkını yok sayar.
  const fold = (x) => x.toLocaleLowerCase('tr').replace(/ı/g, 'i')
  const term = fold(q.trim())
  const items = (d?.items ?? []).filter((i) => (type === 'Tümü' || i.type === type) && (!term || fold(i.name).includes(term)))
  const shown = all || term ? items : items.slice(0, 8)
  const old = d && daysTo(d.date) < 0
  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-zinc-500">Hal fiyatları</h2>
        {sources?.length > 0 && (
          <select value={city ?? ''} onChange={(e) => { setCity(e.target.value); setAll(false) }} aria-label="Hal ili"
            className="h-8 rounded-lg border border-zinc-300 bg-white px-2 text-sm">
            {sources.map((s) => <option key={s.cityCode} value={s.cityCode}>{s.cityName} hali</option>)}
          </select>
        )}
      </div>
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {rep.loading ? <div className="p-4"><Spinner label="Hal bülteni alınıyor…" /></div> : rep.error ? <p className="p-4 text-sm text-amber-800">{rep.error}</p> : d && (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 p-3">
              <div className="flex gap-1" role="tablist" aria-label="Ürün türü">
                {types.map((t) => (
                  <button key={t} role="tab" aria-selected={type === t} onClick={() => setType(t)}
                    className={cx('h-8 rounded-lg px-2.5 text-sm', type === t ? 'bg-forest-50 font-medium text-forest-800' : 'text-zinc-600 hover:bg-zinc-50')}>{t}</button>
                ))}
              </div>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün ara" aria-label="Ürün ara"
                className="ml-auto h-8 w-36 rounded-lg border border-zinc-300 px-2 text-sm focus:border-forest-700 focus:outline-none" />
            </div>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-zinc-500"><th className="px-4 py-2 font-medium">Ürün</th><th className="px-2 py-2 text-right font-medium">En düşük</th><th className="px-2 py-2 text-right font-medium">En yüksek</th><th className="px-4 py-2 text-right font-medium">Ortalama</th></tr></thead>
              <tbody className="divide-y divide-zinc-100">
                {shown.map((i) => (
                  <tr key={`${i.name}-${i.unit}`}>
                    <td className="px-4 py-2"><span className="font-medium">{i.name}</span> <span className="text-xs text-zinc-400">/ {i.unit}</span></td>
                    <td className="px-2 py-2 text-right tabular-nums text-zinc-600">{i.min != null ? `${fmtNum(i.min, 2)} ₺` : '–'}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-zinc-600">{i.max != null ? `${fmtNum(i.max, 2)} ₺` : '–'}</td>
                    <td className="px-4 py-2 text-right font-medium tabular-nums">{i.average != null ? `${fmtNum(i.average, 2)} ₺` : '–'}</td>
                  </tr>
                ))}
                {!shown.length && <tr><td colSpan={4} className="px-4 py-3 text-zinc-500">Ürün bulunamadı</td></tr>}
              </tbody>
            </table>
            {!term && items.length > 8 && (
              <button onClick={() => setAll(!all)} className="w-full border-t border-zinc-100 py-2 text-sm font-medium text-forest-800 hover:bg-zinc-50">{all ? 'Daha az göster' : `Tümünü göster (${items.length})`}</button>
            )}
            <p className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-500">
              Bülten: {new Date(d.date).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', weekday: 'long' })}{old && ' (hafta sonu ve tatillerde bülten yayımlanmaz)'} · Kaynak: <a href={d.sourceUrl} target="_blank" rel="noreferrer" className="underline">{d.source}</a>
              {sources?.length === 1 && ' · Diğer iller, açık veri yayınlayan belediyeler eklendikçe gelecek.'}
            </p>
          </>
        )}
      </div>
    </section>
  )
}
