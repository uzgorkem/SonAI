// Tarih yardımcıları (web: frontend/src/lib/reminders.js ile aynı).
/** Yerel saate göre YYYY-AA-GG. */
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDay(d) }
export const daysUntil = (iso) => Math.round((new Date(iso.slice(0, 10) + 'T12:00:00') - new Date(isoDay() + 'T12:00:00')) / 86400000)
export const whenText = (iso) => {
  const n = daysUntil(iso)
  if (n === 0) return 'Bugün'
  if (n === 1) return 'Yarın'
  if (n === -1) return 'Dün'
  if (n < 0) return `${-n} gün geçti`
  if (n < 7) return `${n} gün sonra`
  if (n < 60) return `${Math.round(n / 7)} hafta sonra`
  return `${Math.round(n / 30)} ay sonra`
}
