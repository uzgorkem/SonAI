export const CROPS = ['Buğday', 'Arpa', 'Mısır', 'Ayçiçeği', 'Nohut', 'Domates', 'Elma', 'Ceviz', 'Üzüm', 'Şeker pancarı']
export const DISTRICTS = ['Polatlı', 'Haymana', 'Beypazarı', 'Ayaş', 'Çubuk', 'Kalecik', 'Gölbaşı', 'Nallıhan']

export const IRRIGATION = { Kuru: 'Kuru (susuz)', Damla: 'Damla', Yagmurlama: 'Yağmurlama', Salma: 'Salma', Pivot: 'Pivot' }
export const ACTIVITY = {
  Gubreleme: { label: 'Gübreleme', color: '#b7791f' },
  Ilaclama: { label: 'İlaçlama', color: '#9b2c2c' },
  Sulama: { label: 'Sulama', color: '#2b6cb0' },
  Capalama: { label: 'Çapalama', color: '#6b4f2a' },
  Budama: { label: 'Budama', color: '#2d6a3e' },
  Hasat: { label: 'Hasat', color: '#c05621' },
  Ekim: { label: 'Ekim / Dikim', color: '#276749' },
  Diger: { label: 'Diğer', color: '#4a5568' },
}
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

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')
export const fmtNum = (n, d = 0) => Number(n ?? 0).toLocaleString('tr-TR', { maximumFractionDigits: d })
export const today = () => new Date().toISOString().slice(0, 10)
