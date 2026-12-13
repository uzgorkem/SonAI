import { LOC } from './i18n/core'
export const CROPS = ['Buğday', 'Arpa', 'Mısır', 'Ayçiçeği', 'Nohut', 'Domates', 'Elma', 'Ceviz', 'Üzüm', 'Şeker pancarı']
export const DISTRICTS = ['Polatlı', 'Haymana', 'Beypazarı', 'Ayaş', 'Çubuk', 'Kalecik', 'Gölbaşı', 'Nallıhan']

export const IRRIGATION = { Kuru: 'Kuru (susuz)', Damla: 'Damla', Yagmurlama: 'Yağmurlama', Salma: 'Salma', Pivot: 'Pivot' }
// Sıra: formdaki düğme sırası (en sık yapılanlar önce).
export const ACTIVITY = {
  Ilaclama: { label: 'Zirai ilaçlama', color: '#9b2c2c' },
  Gubreleme: { label: 'Gübreleme', color: '#b7791f' },
  Sulama: { label: 'Sulama', color: '#2b6cb0' },
  ToprakIsleme: { label: 'Toprak işleme', color: '#6b4f2a' },
  Ekim: { label: 'Ekim / Dikim', color: '#276749' },
  Hasat: { label: 'Hasat', color: '#c05621' },
  Capalama: { label: 'Çapalama', color: '#8a6d3b' },
  Budama: { label: 'Budama', color: '#2d6a3e' },
  Diger: { label: 'Diğer', color: '#4a5568' },
}
export const REVIEW = {
  Goruldu: { label: 'Mühendis gördü', cls: 'bg-sky-100 text-sky-900' },
  Onaylandi: { label: 'Mühendis onayladı', cls: 'bg-forest-800 text-white' },
}
/** "50 kg", "2,5 litre/dekar"; eski kayıtlarda yalnızca doz metni olabilir. */
export const fmtAmount = (a) => [a.quantity != null ? `${fmtNum(a.quantity, 2)} ${a.unit ?? ''}`.trim() : null, a.dose].filter(Boolean).join(' · ')
export const SEVERITY = {
  Bilgi: { label: 'Bilgi', cls: 'bg-sky-50 border-sky-700 text-sky-900' },
  Uyari: { label: 'Uyarı', cls: 'bg-amber-50 border-amber-600 text-amber-950' },
  Kritik: { label: 'Kritik', cls: 'bg-red-50 border-red-700 text-red-950' },
}
export const CROP_COLORS = {
  Buğday: '#b7791f', Arpa: '#d69e2e', Mısır: '#ecc94b', Ayçiçeği: '#f6ad55', Nohut: '#a0785a',
  Domates: '#c53030', Elma: '#2f855a', Ceviz: '#6b4f2a', Üzüm: '#6b46c1', 'Şeker pancarı': '#805ad5',
}
export const ANKARA_CENTER = [39.93, 32.6]

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(LOC(), { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString(LOC(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')
export const fmtNum = (n, d = 0) => Number(n ?? 0).toLocaleString(LOC(), { maximumFractionDigits: d })
export const today = () => new Date().toISOString().slice(0, 10)

// --- Reçete modülü ---
export const RX_STATUS = {
  Taslak: { label: 'Taslak', cls: 'bg-zinc-100 text-zinc-700' },
  Onaylandi: { label: 'Onaylandı', cls: 'bg-forest-50 text-forest-800' },
  KismenUygulandi: { label: 'Kısmen uygulandı', cls: 'bg-sky-50 text-sky-800' },
  Tamamlandi: { label: 'Tamamlandı', cls: 'bg-zinc-900 text-white' },
  SuresiDoldu: { label: 'Süresi doldu', cls: 'bg-amber-50 text-amber-900' },
  IptalEdildi: { label: 'İptal edildi', cls: 'bg-red-50 text-red-800 line-through' },
}
export const PRODUCT_TYPE = { Ilac: 'İlaç', Gubre: 'Gübre', Tohum: 'Tohum' }
export const PRODUCT_UNITS = ['ml', 'g', 'kg', 'L', 'adet']
export const ISSUE = {
  Hata: { label: 'Engel', cls: 'border-red-200 bg-red-50 text-red-900', dot: 'bg-red-600' },
  Uyari: { label: 'Uyarı', cls: 'border-amber-200 bg-amber-50 text-amber-950', dot: 'bg-amber-500' },
  Bilgi: { label: 'Bilgi', cls: 'border-zinc-200 bg-zinc-50 text-zinc-700', dot: 'bg-zinc-400' },
}
export const addDays = (n, from = new Date()) => { const x = new Date(from); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) }

export const fmtPhone = (p) => (p && /^05\d{9}$/.test(p) ? `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7, 9)} ${p.slice(9)}` : p || '—')
/** T.C. kimlik no algoritması (backend TurkishId ile aynı). */
export function isValidTc(v) {
  if (!/^[1-9]\d{10}$/.test(v || '')) return false
  const d = [...v].map(Number)
  const d10 = ((((d[0] + d[2] + d[4] + d[6] + d[8]) * 7 - (d[1] + d[3] + d[5] + d[7])) % 10) + 10) % 10
  return d[9] === d10 && d[10] === d.slice(0, 10).reduce((a, b) => a + b, 0) % 10
}
export const normalizePhone = (v) => {
  let d = (v || '').replace(/\D/g, '')
  if (d.startsWith('90') && d.length === 12) d = d.slice(2)
  if (d.length === 10 && d[0] === '5') d = '0' + d
  return /^05\d{9}$/.test(d) ? d : null
}
export const FERT_ORIGINS = ['Organik', 'Kimyasal', 'Organomineral']
export const FERT_FORMS = ['Katı', 'Sıvı']
export const INGREDIENT_UNITS = ['g/L', 'g/kg', '%']
