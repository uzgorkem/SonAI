// Hava durumunu sade dille anlatan yardımcılar (web: FarmerHome.jsx dayLook).
import { Cloud, CloudRain, CloudSun, Snowflake, Sun, Wind } from 'lucide-react-native'

export const r0 = (n) => Math.round(n)
export function dayLook(d) {
  if (!d) return { icon: CloudSun, text: '' }
  if (d.tempMin <= 0 && d.precipitation >= 1) return { icon: Snowflake, text: 'Kar ya da buz olabilir' }
  if (d.precipitation >= 5) return { icon: CloudRain, text: 'Yağmurlu' }
  if (d.precipitation >= 1) return { icon: CloudRain, text: 'Hafif yağmur' }
  if (d.windMax >= 40) return { icon: Wind, text: 'Rüzgarlı' }
  if (d.humidityMean >= 80) return { icon: Cloud, text: 'Bulutlu' }
  return { icon: Sun, text: 'Açık hava' }
}
/** Bugün için 0-2 sade öneri. */
export function todayNotes(w) {
  const today = w?.forecast?.[0]
  if (!today) return []
  const notes = []
  if (today.tempMin <= 0) notes.push(`Gece don var (${r0(today.tempMin)}°). Fidelerinizi koruyun.`)
  if (today.precipitation >= 5) notes.push('Bugün ilaç ve gübre atmayın, yağmur yıkar.')
  const spray = w.warnings?.find((x) => x.type === 'spray')
  if (spray?.level === 'ok' && !notes.length) notes.push('Bugün ilaçlama için uygun saatler var.')
  return notes
}
export const weekday = (iso) => new Date(iso).toLocaleDateString('tr-TR', { weekday: 'short' })
