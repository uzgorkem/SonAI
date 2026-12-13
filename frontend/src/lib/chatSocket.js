// Canlı mesajlaşma bağlantısı. Gerçek modda SignalR (/hubs/chat), önizlemede tarayıcı içi olay yolu.
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { DEMO, tokenStore } from '../api/client'
import { chatBus } from '../api/mockChat'

// Render'da yalnızca servis adresi (sonai-api.onrender.com) verilebilir; https:// eklenir.
const RAW_BASE = import.meta.env.VITE_API_URL || ''
const BASE = RAW_BASE && !/^https?:\/\//.test(RAW_BASE) ? `https://${RAW_BASE}` : RAW_BASE.replace(/\/$/, '')

/** { on(event, fn), off(event, fn), typing(conversationId), start(), stop(), onState(fn) } */
export function createChatSocket(userId) {
  if (DEMO) {
    const handlers = {}
    const listener = (e) => { const { type, userIds, data } = e.detail; if (userIds.includes(userId)) (handlers[type] || []).forEach((fn) => fn(data)) }
    return {
      on: (t, fn) => { (handlers[t] ||= []).push(fn) },
      off: (t, fn) => { handlers[t] = (handlers[t] || []).filter((x) => x !== fn) },
      typing: () => {},
      start: async () => chatBus.addEventListener('chat', listener),
      stop: async () => chatBus.removeEventListener('chat', listener),
      onState: (fn) => fn('connected'),
    }
  }
  const conn = new HubConnectionBuilder()
    .withUrl(`${BASE}/hubs/chat`, { accessTokenFactory: () => tokenStore.get() })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 20000, 30000])
    .configureLogging(LogLevel.Warning)
    .build()
  const stateFns = []
  const setState = (s) => stateFns.forEach((fn) => fn(s))
  conn.onreconnecting(() => setState('reconnecting'))
  conn.onreconnected(() => setState('connected'))
  conn.onclose(() => setState('disconnected'))
  let stopped = false
  const start = async () => {
    // Otomatik yeniden bağlanma ilk bağlantıyı kapsamaz; ilk bağlantıyı aralıklarla deneriz.
    for (let i = 0; !stopped; i++) {
      try { await conn.start(); setState('connected'); return } catch { setState('disconnected'); await new Promise((r) => setTimeout(r, Math.min(30000, 2000 * 2 ** i))) }
    }
  }
  return {
    on: (t, fn) => conn.on(t, fn),
    off: (t, fn) => conn.off(t, fn),
    typing: (conversationId) => { if (conn.state === 'Connected') conn.invoke('Typing', conversationId).catch(() => {}) },
    start,
    stop: async () => { stopped = true; await conn.stop() },
    onState: (fn) => stateFns.push(fn),
  }
}
