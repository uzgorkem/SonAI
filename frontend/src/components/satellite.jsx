// Tarla sağlığı (uydu) parçaları: harita, sezon grafiği, tespit listesi, mühendis özeti paneli.
import { useEffect, useId, useMemo } from 'react'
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

/** Kart ve Durum sekmesi için seviye renkleri. */
export const HEALTH = {
  Sorun: { label: 'Sorun', text: 'text-red-700', dot: 'bg-red-600', border: 'border-red-200', stroke: '#c62828', ring: '#d9534f' },
  Dikkat: { label: 'Dikkat', text: 'text-amber-700', dot: 'bg-amber-500', border: 'border-amber-200', stroke: '#e9a23b', ring: '#e9a23b' },
  Iyi: { label: 'İyi', text: 'text-forest-700', dot: 'bg-forest-600', border: 'border-zinc-200', stroke: '#1e7b45', ring: '#2f7d4f' },
  Bos: { label: 'Boş', text: 'text-zinc-500', dot: 'bg-zinc-400', border: 'border-zinc-200', stroke: '#9ca3af', ring: '#9ca3af' },
}

/** Kart görseli: arazi sınırı içinde son NDVI haritası (yoksa ortalama rengi). Harita karosu kullanmaz. */
export function FieldThumb({ boundary, thumb, ndvi, level, height = 170 }) {
  const id = 'ft' + useId().replace(/[^a-zA-Z0-9]/g, '')
  if (!(boundary?.length >= 3)) return <div className="bg-[#cfc7aa]" style={{ height }} />
  const k = Math.cos((boundary[0][0] * Math.PI) / 180)
  const pts = boundary.map(([la, lo]) => [lo * k, -la])
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const w = x1 - x0 || 1e-6, h = y1 - y0 || 1e-6
  const W = 320, H = 170, pad = 18
  const sc = Math.min((W - 2 * pad) / w, (H - 2 * pad) / h)
  const ox = (W - w * sc) / 2, oy = (H - h * sc) / 2
  const P = ([x, y]) => [ox + (x - x0) * sc, oy + (y - y0) * sc]
  const d = 'M' + pts.map((p) => P(p).map((v) => v.toFixed(1)).join(' ')).join(' L') + ' Z'
  const img = thumb?.ndvi && (() => { const [a, b] = P([thumb.west * k, -thumb.north]); const [c, e] = P([thumb.east * k, -thumb.south]); return { x: a, y: b, w: c - a, h: e - b } })()
  const fill = level === 'Bos' ? '#a8916b' : ndvi != null ? colorFor('ndvi', ndvi) : '#d4d4d8'
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="block w-full" style={{ height }} role="img" aria-label="Uydu görünümü">
      <defs><clipPath id={id}><path d={d} /></clipPath></defs>
      <rect width={W} height={H} fill="#bdb394" />
      <g clipPath={`url(#${id})`}>
        <rect width={W} height={H} fill={fill} />
        {img && <image href={thumb.ndvi} x={img.x} y={img.y} width={img.w} height={img.h} preserveAspectRatio="none" />}
      </g>
      <path d={d} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  )
}

/** Son 8 haftanın bitki gelişimi (NDVI) çizgisi. */
export function Sparkline({ points, color = '#1e7b45', height = 32 }) {
  const vals = points.map((p) => p.ndvi)
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 0.05
  const W = 300, H = 44, n = vals.length
  const xy = vals.map((v, i) => [10 + (i * (W - 20)) / Math.max(1, n - 1), 6 + (1 - (v - lo) / span) * (H - 12)])
  const last = xy.at(-1)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="min-w-0 flex-1" style={{ height }} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={xy.map((p) => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="4" fill={color} />
    </svg>
  )
}
