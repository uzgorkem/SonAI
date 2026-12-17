// Önizleme (VITE_DEMO): Tarla sağlığı uydu verisi. Backend'deki örnek veriyle aynı mantık; açıkça "örnek" işaretli.
const iso = (dt) => dt.toISOString().slice(0, 10)
const addDays = (s, n) => { const dt = new Date(s + 'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() + n); return iso(dt) }
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000)
const tr = (v) => v.toFixed(2).replace('.', ',')

function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

export function demoSeries(fieldId) {
  const r = rng(fieldId * 7919)
  const today = iso(new Date())
  const start = addDays(today, -7 * 15 - 3)
  return Array.from({ length: 16 }, (_, i) => {
    const t = i / 15
    let ndvi = 0.18 + 0.5 / (1 + Math.exp(-9 * (t - 0.45))) + (r() - 0.5) * 0.03
    if (fieldId % 3 === 0 && i >= 14) ndvi *= i === 14 ? 0.9 : 0.78
    const ndre = ndvi * 0.62 + (r() - 0.5) * 0.02
    const ndmi = ndvi * 0.55 - 0.08 + (r() - 0.5) * 0.03
    return { date: addDays(start, 7 * i + Math.floor(r() * 2)), ndvi: +ndvi.toFixed(3), ndre: +ndre.toFixed(3), ndmi: +ndmi.toFixed(3) }
  })
}

export function evaluate(series, drop = 15) {
  const out = []
  if (!series.length) return out
  const latest = series.at(-1)
  const prev = series.filter((p) => { const g = daysBetween(p.date, latest.date); return g >= 10 && g <= 21 })
    .sort((a, b) => Math.abs(daysBetween(a.date, latest.date) - 14) - Math.abs(daysBetween(b.date, latest.date) - 14))[0]
  if (prev) {
    const days = daysBetween(prev.date, latest.date)
    const span = days >= 12 && days <= 16 ? 'son 2 haftada' : `son ${days} günde`
    const pct = (k, name, hint) => {
      if (prev[k] < 0.15) return
      const p = (prev[k] - latest[k]) / prev[k] * 100
      if (p >= drop) out.push({ index: k, severity: p >= drop + 10 ? 'Acil' : 'Onemli', title: `${name} ${span} %${Math.round(p)} düştü`, message: `${tr(prev[k])} → ${tr(latest[k])}. ${hint}`, changePercent: -Math.round(p * 10) / 10 })
    }
    pct('ndvi', 'Bitki gelişimi', 'Yeşillik belirgin azaldı. Hastalık, zararlı, don ya da susuzluk olabilir; tarlada kontrol edilmesi iyi olur.')
    pct('ndre', 'Yaprak rengi (klorofil)', 'Yapraklardaki yeşil renk maddesi azaldı; sararma başlamış olabilir.')
    const nd = prev.ndmi - latest.ndmi
    if (nd >= 0.08) out.push({ index: 'ndmi', severity: nd >= 0.15 ? 'Acil' : 'Onemli', title: 'Bitkideki nem azaldı', message: `Bitkideki nem ${span} ${tr(prev.ndmi)} → ${tr(latest.ndmi)} seviyesine indi.`, changePercent: null })
  }
  const rank = { Acil: 0, Onemli: 1, Bilgi: 2 }
  return out.sort((a, b) => rank[a.severity] - rank[b.severity])
}

export function summarize(series, findings) {
  if (!series.length) return null
  const latest = series.at(-1)
  if (latest.ndvi < 0.25) return { level: 'Bos', score: 0, sentence: 'Tarlada bitki örtüsü görünmüyor (hasat edilmiş ya da henüz çıkış olmamış).' }
  const prev = series.at(-3)
  let score = 100
  if (prev) { score -= 1.5 * Math.max(0, (prev.ndvi - latest.ndvi) / prev.ndvi * 100); score -= 0.5 * Math.max(0, (prev.ndre - latest.ndre) / prev.ndre * 100); score -= 50 * Math.max(0, prev.ndmi - latest.ndmi) }
  score = Math.max(0, Math.min(100, Math.round(score)))
  const top = findings.find((f) => f.severity !== 'Bilgi')
  const level = top?.severity === 'Acil' || score < 60 ? 'Sorun' : top || score < 80 ? 'Dikkat' : 'Iyi'
  return { level, score, sentence: top ? top.title + '.' : `Bitki gelişimi ${tr(prev.ndvi)} → ${tr(latest.ndvi)}, artıyor. Sorun görülmedi.` }
}

export function satelliteRoutes({ ok, getField, visibleFields, user }) {
  const bbox = (b) => ({ south: Math.min(...b.map((p) => p[0])), west: Math.min(...b.map((p) => p[1])), north: Math.max(...b.map((p) => p[0])), east: Math.max(...b.map((p) => p[1])) })
  return [
    ['GET', /^\/satellite\/status$/, () => ok({ enabled: true })],
    ['GET', /^\/satellite\/field\/(\d+)$/, ([id]) => {
      const f = getField(id)
      if (!(f.boundary?.length >= 3)) return ok({ enabled: true, isDemo: false, status: 'no_boundary', statusMessage: 'Uydu analizi için arazinin sınırını haritada çizin.', series: [], findings: [], map: null, latest: null })
      const series = demoSeries(f.id), last = series.at(-1)
      return ok({ enabled: true, isDemo: true, status: 'ok', statusMessage: 'Örnek veri: Copernicus bağlantısı kurulunca gerçek uydu verisi gelecek.',
        lastCheckedAt: new Date(Date.now() - 2 * 864e5).toISOString(), nextCheckAt: new Date(Date.now() + 5 * 864e5).toISOString(),
        latest: last, series, map: { date: last.date, ...bbox(f.boundary), ndvi: null, ndre: null, ndmi: null, mean: last }, findings: evaluate(series), health: summarize(series, evaluate(series)) })
    }],
    ['GET', /^\/satellite\/overview$/, () => {
      const rank = { Sorun: 0, Dikkat: 1, Iyi: 2 }
      const items = visibleFields().map((f) => {
        const base = { fieldId: f.id, fieldName: f.name, farmerId: f.userId, farmerName: user(f.userId)?.fullName ?? '', crop: f.crop, village: f.village }
        if (!(f.boundary?.length >= 3)) return { ...base, status: 'no_boundary', latest: null, ndviChange: null, finding: null }
        const s = demoSeries(f.id), last = s.at(-1), prev = s.at(-3)
        const all = evaluate(s)
        return { ...base, status: 'ok', latest: last, ndviChange: +(last.ndvi - prev.ndvi).toFixed(3), finding: all[0] ?? null, health: summarize(s, all), spark: s.slice(-8), findingCount: all.length, thumb: null }
      }).sort((a, b) => (rank[a.health?.level] ?? 3) - (rank[b.health?.level] ?? 3))
      return ok({ enabled: true, isDemo: true, items })
    }],
    ['GET', /^\/satellite\/problems$/, () => {
      const items = visibleFields().filter((f) => f.boundary?.length >= 3).map((f) => {
        const s = demoSeries(f.id), top = evaluate(s).find((x) => x.severity !== 'Bilgi')
        return top && { fieldId: f.id, fieldName: f.name, farmerName: user(f.userId)?.fullName ?? '', crop: f.crop, village: f.village, date: s.at(-1).date, ndvi: s.at(-1).ndvi, finding: top }
      }).filter(Boolean)
      return ok({ enabled: true, isDemo: true, items })
    }],
  ]
}
