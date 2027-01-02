// Takvim yardımcıları: tarih, telefon bildirimi (Web Push + uygulama açıkken yerel bildirim) ve telefon takvimine aktarma (.ics).
import { DEMO } from '../api/client'
import { pushApi } from '../api/services'

/** Yerel saate göre YYYY-AA-GG. */
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDay(d) }
export const daysUntil = (iso) => Math.round((new Date(iso + 'T12:00:00') - new Date(isoDay() + 'T12:00:00')) / 86400000)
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

// ---- Telefon bildirimleri ----
const supported = () => typeof window !== 'undefined' && 'Notification' in window
const pushSupported = () => supported() && 'serviceWorker' in navigator && 'PushManager' in window && window.isSecureContext
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

let swReg = null
/** Service worker'ı kaydeder (önizleme dosyasında ve desteklemeyen tarayıcıda sessizce geçer). */
export async function registerSW() {
  if (swReg || DEMO || !('serviceWorker' in navigator) || !window.isSecureContext) return swReg
  try { swReg = await navigator.serviceWorker.register('/sw.js') } catch { swReg = null }
  return swReg
}

const b64ToBytes = (s) => {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}
const bytesToB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** Durum: unsupported | ios-install (iPhone'da önce ana ekrana eklenmeli) | denied | off | local (yalnızca uygulama açıkken) | on */
export async function notifyState() {
  if (!supported()) return isIos() && !isStandalone() ? 'ios-install' : 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  if (Notification.permission !== 'granted') return 'off'
  if (!pushSupported() || DEMO) return 'local'
  const reg = await registerSW()
  const sub = await reg?.pushManager.getSubscription().catch(() => null)
  return sub ? 'on' : 'local'
}

/** İzin ister ve bu cihazı sunucuya kaydeder. Dönen değer notifyState() ile aynı. */
export async function enableNotifications() {
  if (!supported()) return notifyState()
  const p = await Notification.requestPermission()
  if (p !== 'granted') return p === 'denied' ? 'denied' : 'off'
  if (!pushSupported() || DEMO) return 'local'
  const reg = await registerSW()
  if (!reg) return 'local'
  await navigator.serviceWorker.ready
  const { publicKey, enabled } = await pushApi.key()
  if (!enabled) return 'local'
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) })
  await pushApi.subscribe({ endpoint: sub.endpoint, p256dh: bytesToB64(sub.getKey('p256dh')), auth: bytesToB64(sub.getKey('auth')), userAgent: navigator.userAgent })
  return 'on'
}

export async function disableNotifications() {
  const reg = await registerSW()
  const sub = await reg?.pushManager.getSubscription().catch(() => null)
  if (sub) { await pushApi.unsubscribe(sub.endpoint).catch(() => {}); await sub.unsubscribe().catch(() => {}) }
  return notifyState()
}

/** Bildirim göster: service worker varsa onunla (telefonda zorunlu), yoksa doğrudan. */
export async function showLocal(title, body, url, tag) {
  if (!supported() || Notification.permission !== 'granted') return false
  const reg = await registerSW()
  try {
    if (reg) await reg.showNotification(title, { body, tag, data: { url }, icon: '/icon-192.png' })
    else { const n = new Notification(title, { body, tag }); n.onclick = () => { window.focus(); location.hash = url; n.close() } }
    return true
  } catch { return false }
}

const SHOWN_KEY = 'sonai.reminders.shown'
const OFFSET_TEXT = { 0: 'Bugün', 1: 'Yarın', 7: '1 hafta kaldı', 30: '1 ay kaldı' }
/** Bugün hatırlatılması gerekenler. Anahtar sunucudakiyle aynıdır, böylece aynı hatırlatma iki kez gösterilmez. */
export function dueToday(events) {
  const today = isoDay()
  const out = []
  for (const e of events ?? []) {
    if (e.done) continue
    for (const o of e.remindOffsets ?? []) {
      if (addDays(e.date, -o) !== today) continue
      out.push({ key: `${e.key}|${e.date.replaceAll('-', '')}|${o}`, title: `${OFFSET_TEXT[o] ?? `${o} gün kaldı`}: ${e.title}`, body: e.text || e.fieldName || '', url: e.link || '/takvim' })
    }
  }
  return out
}
/** Uygulama açıldığında bugünün hatırlatmalarını yerel bildirim olarak gösterir (sunucu bildirimi gelmemişse). */
export async function notifyDue(events) {
  if (!supported() || Notification.permission !== 'granted') return
  let shown = {}
  try { shown = JSON.parse(localStorage.getItem(SHOWN_KEY)) ?? {} } catch { /* yok */ }
  const now = Date.now()
  for (const n of dueToday(events)) {
    if (shown[n.key]) continue
    if (await showLocal(n.title, n.body, n.url, n.key)) shown[n.key] = now
  }
  shown = Object.fromEntries(Object.entries(shown).filter(([, t]) => now - t < 40 * 86400000))
  try { localStorage.setItem(SHOWN_KEY, JSON.stringify(shown)) } catch { /* yok */ }
}

// ---- Telefon takvimine aktarma (.ics) ----
const icsText = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')
/** Olayları .ics dosyası olarak indirir; telefonun takvim uygulaması açar ve uyarıları kendisi kurar. */
export function downloadIcs(events, name = 'sonai-takvim') {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SonAI//Takvim//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  for (const e of events) {
    const d = e.date.replaceAll('-', '')
    lines.push('BEGIN:VEVENT', `UID:${e.key}-${d}@sonai`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(e.date, 1).replaceAll('-', '')}`,
      `SUMMARY:${icsText(e.title)}`)
    const desc = [e.text, e.fieldName && `Arazi: ${e.fieldName}`].filter(Boolean).join('\n')
    if (desc) lines.push(`DESCRIPTION:${icsText(desc)}`)
    for (const o of e.remindOffsets ?? [0]) {
      // Gün başından itibaren: o gün 08:00'de (tüm gün olaylarında -P0DT... saat 00:00'a göre hesaplanır).
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(e.title)}`, `TRIGGER:${o === 0 ? 'PT8H' : `-P${o - 1}DT16H`}`, 'END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = `${name}.ics`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
