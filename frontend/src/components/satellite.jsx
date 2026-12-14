// Tarla sağlığı (uydu) parçaları: harita, sezon grafiği, tespit listesi, mühendis özeti paneli.
import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, ImageOverlay, Polygon, useMap } from 'react-leaflet'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChevronRight, Droplets, Info, Leaf, Satellite, TrendingDown } from 'lucide-react'
import { LOC } from '../i18n/core'
import { cx } from './ui'

export const INDICES = {
  ndvi: { label: 'Gelişim', long: 'Bitki gelişimi', code: 'NDVI', color: '#1e7b45', icon: Leaf, desc: 'Yeşillik ve bitki yoğunluğu' },
  ndre: { label: 'Klorofil', long: 'Yaprak rengi (klorofil)', code: 'NDRE', color: '#c27c0e', icon: Leaf, desc: 'Yapraktaki yeşil renk maddesi; sararmayı erken gösterir' },
  ndmi: { label: 'Nem', long: 'Bitkideki nem', code: 'NDMI', color: '#2f6fb5', icon: Droplets, desc: 'Yaprak ve gövdedeki su' },
}
const RED_GREEN = ['#d7301f', '#fc8d59', '#fee08b', '#91cf60', '#1a9850']
const DRY_WET = ['#a6611a', '#dfc27d', '#f5f5f5', '#80cdc1', '#2166ac']
const ramp = (k) => (k === 'ndmi' ? DRY_WET : RED_GREEN)

export const fmtIdx = (v) => (v == null ? '—' : Number(v).toLocaleString(LOC(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
const shortDate = (d) => new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })

/** Görüntü yoksa (örnek veri) arazi, ortalama değerin rengiyle boyanır. */
function colorFor(k, v) {
  const [lo, hi] = k === 'ndmi' ? [-0.2, 0.4] : k === 'ndre' ? [0.05, 0.45] : [0.1, 0.8]
  const c = ramp(k)
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)))
  return c[Math.round(t * (c.length - 1))]
}

function Fit({ bounds }) {
  const map = useMap()
  useEffect(() => { map.fitBounds(bounds, { padding: [20, 20], maxZoom: 17 }) }, [map, bounds])
  return null
}

/** Renkli tarla haritası. layer: ndvi | ndre | ndmi. */
export function SatelliteMap({ field, map, layer, height = 320 }) {
  const bounds = useMemo(() => [[map.south, map.west], [map.north, map.east]], [map.south, map.west, map.north, map.east])
  const img = map[layer]
  const meta = INDICES[layer]
  const value = map.mean?.[layer]
  return (
    <div>
      <div className="relative overflow-hidden rounded-lg border border-zinc-200" style={{ height }}>
        <MapContainer bounds={bounds} scrollWheelZoom={false} className="h-full w-full" attributionControl={false}>
          <TileLayer maxZoom={19} url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
          {img && <ImageOverlay url={img} bounds={bounds} opacity={0.9} />}
          {field.boundary?.length >= 3 && (
            <Polygon positions={field.boundary} pathOptions={img ? { color: '#fff', weight: 3, fillOpacity: 0 } : { color: '#fff', weight: 3, fillColor: colorFor(layer, value), fillOpacity: 0.75 }} />
          )}
          <Fit bounds={bounds} />
        </MapContainer>
        <div className="pointer-events-none absolute right-3 top-3 z-[500] rounded-lg bg-white/95 px-3 py-2 text-sm shadow-sm">
          <b className="block">{meta.long} ({meta.code})</b>
          <span className="text-zinc-600">Tarla ortalaması {fmtIdx(value)}</span>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-zinc-600">
        <span>{layer === 'ndmi' ? 'Kuru' : 'Zayıf'}</span>
        <div className="h-2.5 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${ramp(layer).join(',')})` }} />
        <span>{layer === 'ndmi' ? 'Nemli' : 'Çok iyi'}</span>
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        {img ? 'Renkler tarlanın kendi ortalamasına göredir: kırmızı bölgeler tarlanın geri kalanından zayıf.' : 'Ayrıntılı görüntü yok; arazi ortalama değerin rengiyle gösteriliyor.'}
      </p>
    </div>
  )
}

/** Sezon grafiği: üç indeks aynı ölçekte (-1…1). Seçili katman öne çıkar. */
export function SeasonChart({ series, layer }) {
  const data = series.map((p) => ({ ...p, t: new Date(p.date).getTime() }))
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="#f0f0ee" vertical={false} />
          <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={shortDate} tick={{ fontSize: 12, fill: '#71717a' }} tickLine={false} axisLine={{ stroke: '#e4e4e7' }} minTickGap={24} />
          <YAxis tickFormatter={fmtIdx} tick={{ fontSize: 12, fill: '#71717a' }} tickLine={false} axisLine={false} width={52} domain={['auto', 'auto']} />
          <Tooltip labelFormatter={(t) => new Date(t).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' })}
            formatter={(v, name) => [fmtIdx(v), name]} contentStyle={{ borderRadius: 8, borderColor: '#e4e4e7', fontSize: 13 }} />
          <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
          {Object.entries(INDICES).map(([k, m]) => (
            <Line key={k} dataKey={k} name={m.long} stroke={m.color} strokeWidth={2} strokeOpacity={k === layer ? 1 : 0.4}
              dot={{ r: k === layer ? 3.5 : 0, strokeWidth: 0, fill: m.color }} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

const SEV = {
  Acil: { tag: 'ACİL', box: 'bg-red-50 text-red-700', tagCls: 'bg-red-50 text-red-700 ring-red-200' },
  Onemli: { tag: 'ÖNEMLİ', box: 'bg-amber-50 text-amber-700', tagCls: 'bg-amber-50 text-amber-800 ring-amber-200' },
  Bilgi: { tag: null, box: 'bg-sky-50 text-sky-700', tagCls: '' },
}

export function FindingRow({ f, to }) {
  const s = SEV[f.severity] ?? SEV.Bilgi
  const Icon = f.severity === 'Bilgi' ? Info : f.index === 'ndmi' ? Droplets : TrendingDown
  const body = (
    <>
      <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-lg', s.box)}><Icon className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{f.title} {s.tag && <span className={cx('ml-1 rounded px-1.5 py-0.5 align-middle text-[11px] font-semibold ring-1', s.tagCls)}>{s.tag}</span>}</span>
        <span className="block text-sm text-zinc-600">{f.message}</span>
      </span>
      {to && <ChevronRight className="mt-2 size-4 shrink-0 text-zinc-400" />}
    </>
  )
  return to
    ? <Link to={to} className="flex gap-3 px-4 py-3 hover:bg-zinc-50">{body}</Link>
    : <div className="flex gap-3 px-4 py-3">{body}</div>
}

/** Mühendis özeti: uyduda düşüş görülen araziler. Özellik kapalıysa ya da sorun yoksa hiç görünmez. */
export function SatelliteProblemsPanel({ data }) {
  if (!data?.enabled || !data.items.length) return null
  return (
    <section className="rounded-xl border border-zinc-200 bg-white">
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <h2 className="flex items-center gap-2 font-semibold"><Satellite className="size-4 text-zinc-500" />Uyduda düşüş görülen araziler ({data.items.length})</h2>
        <span className="flex items-center gap-3 text-xs">{data.isDemo && <span className="text-zinc-500">Örnek veri</span>}<Link to="/tarla-sagligi" className="font-medium text-forest-800">Tümü</Link></span>
      </div>
      <ul className="mt-2 divide-y divide-zinc-100 border-t border-zinc-100">
        {data.items.slice(0, 6).map((p) => (
          <li key={p.fieldId}>
            <FindingRow f={{ ...p.finding, title: `${p.fieldName} · ${p.farmerName}`, message: `${p.finding.title}. ${p.crop}${p.village ? ` · ${p.village}` : ''} · ${shortDate(p.date)} görüntüsü` }} to={`/arazi/${p.fieldId}?sekme=saglik`} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Arazilerim listesinde arazinin altında tek satırlık uydu durumu. */
export function FieldHealthLine({ item: i }) {
  if (i.status === 'no_boundary') return null
  const sev = i.finding?.severity
  const tone = sev === 'Acil' ? 'text-red-700' : sev === 'Onemli' ? 'text-amber-800' : 'text-zinc-600'
  const dot = sev === 'Acil' ? 'bg-red-600' : sev === 'Onemli' ? 'bg-amber-500' : i.status === 'ok' ? 'bg-forest-600' : 'bg-zinc-300'
  const text = i.status === 'waiting' ? 'Uydu verisi bekleniyor'
    : sev && sev !== 'Bilgi' ? i.finding.title
    : `Bitki gelişimi ${fmtIdx(i.latest?.ndvi)} · belirgin düşüş yok`
  return (
    <p className={cx('mt-0.5 flex items-center gap-1.5 truncate text-sm', tone)}>
      <Satellite className="size-3.5 shrink-0" /><span className={cx('size-2 shrink-0 rounded-full', dot)} /><span className="truncate">{text}</span>
    </p>
  )
}
