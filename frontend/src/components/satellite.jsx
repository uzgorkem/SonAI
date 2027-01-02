// Tarla sağlığı (uydu) parçaları: harita, sezon grafiği, tespit listesi, mühendis özeti paneli.
import { useEffect, useId, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, ImageOverlay, Polygon, useMap } from 'react-leaflet'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CheckCircle2, ChevronRight, Cloud, Droplets, Info, Layers, Leaf, Satellite, TrendingDown } from 'lucide-react'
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

/** Renkli tarla haritası. layer: ndvi | ndre | ndmi. badge: sol üstteki etiket. pixelated: görüntü 10 m'lik gerçek piksellerden oluşur. */
export function SatelliteMap({ field, map, layer, height = 320, badge, pixelated }) {
  const bounds = useMemo(() => [[map.south, map.west], [map.north, map.east]], [map.south, map.west, map.north, map.east])
  const img = map[layer]
  const meta = INDICES[layer]
  const value = map.mean?.[layer]
  return (
    <div>
      <div className="relative overflow-hidden rounded-lg border border-zinc-200" style={{ height }}>
        <MapContainer bounds={bounds} scrollWheelZoom={false} className="h-full w-full" attributionControl={false}>
          <TileLayer maxZoom={19} url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
          {img && <ImageOverlay key={img} url={img} bounds={bounds} opacity={0.9} className={pixelated ? '[image-rendering:pixelated]' : ''} />}
          {field.boundary?.length >= 3 && (
            <Polygon positions={field.boundary} pathOptions={img ? { color: '#fff', weight: 3, fillOpacity: 0 } : { color: '#fff', weight: 3, fillColor: colorFor(layer, value), fillOpacity: 0.75 }} />
          )}
          <Fit bounds={bounds} />
        </MapContainer>
        {badge && <div className="pointer-events-none absolute bottom-3 left-3 z-[500] flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-sm font-semibold shadow-sm">{badge}</div>}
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

const TRUST = {
  Guvenilir: { label: 'Güvenilir', cls: 'bg-forest-50 text-forest-800' },
  Orta: { label: 'Orta güven', cls: 'bg-amber-50 text-amber-800' },
  Dusuk: { label: 'Düşük güven', cls: 'bg-red-50 text-red-700' },
}

/** Haritanın sol altındaki etiket: birleşik görüntü ya da seçili fotoğrafın bulut oranı. */
export const MapBadge = ({ scene }) => scene
  ? <><Cloud className="size-4" />%{scene.cloudPercent} bulutlu</>
  : <><Layers className="size-4" />Birleşik görüntü</>

/** Son uydu fotoğrafları: bulut oranı ve güven etiketi. Seçilen fotoğraf büyük haritada açılır. */
export function ScenePhotos({ composite: c, boundary, layer, selected, onSelect }) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      {c.scenes.map((s) => (
        <button key={s.date} type="button" onClick={() => onSelect(selected === s.date ? null : s.date)} aria-pressed={selected === s.date}
          className={cx('overflow-hidden rounded-lg border bg-white text-left', selected === s.date ? 'border-forest-800 ring-2 ring-forest-800' : 'border-zinc-200 hover:border-zinc-400')}>
          <FieldThumb boundary={boundary} thumb={{ ...c, ndvi: s[layer] }} height={84} pixelated />
          <span className="block px-2 py-2">
            <b className="block text-sm">{shortDate(s.date)}</b>
            <span className="block text-xs text-zinc-600">%{s.cloudPercent} bulutlu</span>
            <span className={cx('mt-1.5 inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold', TRUST[s.trust].cls)}>{TRUST[s.trust].label}</span>
          </span>
        </button>
      ))}
    </div>
  )
}

/** Her fotoğrafın birleşik görüntüdeki payı. */
export function SceneWeights({ scenes }) {
  return (
    <ul className="mt-1 divide-y divide-zinc-100">
      {scenes.map((s) => (
        <li key={s.date} className="py-2.5">
          <span className="flex items-baseline justify-between font-medium"><span>{shortDate(s.date)}</span><b className="tabular-nums">%{Number(s.weight).toLocaleString(LOC(), { maximumFractionDigits: 1 })}</b></span>
          <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-zinc-100"><span className="block h-full rounded-full bg-forest-700" style={{ width: `${s.weight}%` }} /></span>
        </li>
      ))}
    </ul>
  )
}

/** Son fotoğraf öncekilerle uyumlu mu? Karşılaştırma yapılamıyorsa bunu açıkça söyler. */
export function ChangeNote({ composite: c }) {
  if (c.scenes.length < 2) return null
  const [tone, Icon, title, text] = c.suddenDrop
    ? ['border-red-200 bg-red-50 text-red-900', TrendingDown, 'Ani düşüş var.', `Son fotoğraf öncekilerden ${fmtIdx(Math.abs(c.change))} düşük. Hasat, dolu, sel ya da ince bulut olabilir; tarlayı kontrol edin.`]
    : c.change == null
      ? ['border-zinc-200 bg-white text-zinc-700', Info, 'Ani değişim ölçülemedi.', 'Fotoğrafların ortak bulutsuz alanı yetersiz.']
      : ['border-forest-100 bg-forest-50 text-forest-900', CheckCircle2, 'Ani düşüş yok.', 'Son fotoğrafın bulutsuz kısmı öncekilerle uyumlu.']
  return <div className={cx('flex gap-2.5 rounded-xl border px-4 py-3 text-sm', tone)}><Icon className="mt-0.5 size-5 shrink-0" /><p><b>{title}</b> {text}</p></div>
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
export function FieldThumb({ boundary, thumb, ndvi, level, height = 170, pixelated }) {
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
        {img && <image href={thumb.ndvi} x={img.x} y={img.y} width={img.w} height={img.h} preserveAspectRatio="none" style={pixelated ? { imageRendering: 'pixelated' } : undefined} />}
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
