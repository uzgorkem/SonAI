// Tek HTTP istemcisi. Web uygulamasıyla aynı API'yi (/api/v1) kullanır.
// İki çalışma biçimi var: "live" gerçek sunucuya gider, "demo" telefondaki örnek verilerle internetsiz çalışır.
import Constants from 'expo-constants'
import { kv, tokenStore } from '../lib/store'

export const DEFAULT_API_URL = Constants.expoConfig?.extra?.apiUrl || 'https://sonai-api.onrender.com'
const CONFIG_KEY = 'sonai.config'

const state = { mode: 'live', apiUrl: DEFAULT_API_URL, token: null }
let mock = null
const listeners = new Set()

export const normalizeUrl = (u) => {
  const s = (u || '').trim().replace(/\/+$/, '')
  return s && !/^https?:\/\//.test(s) ? `https://${s}` : s
}

/** Açılışta bir kez: kayıtlı ayarları ve oturum jetonunu okur. */
export async function initClient() {
  const cfg = await kv.get(CONFIG_KEY)
  if (cfg) Object.assign(state, { mode: cfg.mode === 'demo' ? 'demo' : 'live', apiUrl: cfg.apiUrl || DEFAULT_API_URL })
  state.token = await tokenStore.get()
  if (state.mode === 'demo') await loadMock()
}

async function loadMock() {
  if (mock) return mock
  const { hydrateStorage } = await import('../lib/polyfills')
  await hydrateStorage(['sonai.demo.v1'])
  mock = await import('../demo/mock')
  return mock
}

export const getConfig = () => ({ mode: state.mode, apiUrl: state.apiUrl })
export async function setConfig({ mode, apiUrl }) {
  if (mode) state.mode = mode
  if (apiUrl !== undefined) state.apiUrl = normalizeUrl(apiUrl) || DEFAULT_API_URL
  if (state.mode === 'demo') await loadMock()
  await kv.set(CONFIG_KEY, { mode: state.mode, apiUrl: state.apiUrl })
}
export const isDemo = () => state.mode === 'demo'
export async function resetDemoData() { if (mock) mock.resetDemo() }

export async function setToken(t) { state.token = t; await tokenStore.set(t) }
/** 401 gelince oturumu kapatmak için. */
export const onUnauthorized = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

const TIMEOUT_MS = 70000 // Ücretsiz sunucu uykudan ~1 dakikada uyanır.

async function request(method, path, body, isForm = false) {
  if (state.mode === 'demo') {
    const m = await loadMock()
    try { return await m.mockRequest(method, path, body) } catch (e) {
      if (e.status === 401) listeners.forEach((fn) => fn())
      throw new ApiError(e.message, e.status)
    }
  }
  const headers = { Accept: 'application/json' }
  if (state.token) headers.Authorization = `Bearer ${state.token}`
  if (body && !isForm) headers['Content-Type'] = 'application/json'
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  let res
  try {
    res = await fetch(`${state.apiUrl}/api/v1${path}`, {
      method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined, signal: ctrl.signal,
    })
  } catch {
    throw new ApiError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin. Sunucu uykudaysa 1 dakika sonra tekrar deneyin.', 0)
  } finally { clearTimeout(timer) }
  let json = null
  try { json = await res.json() } catch { /* boş yanıt */ }
  if (res.status === 401 && state.token) listeners.forEach((fn) => fn())
  if (!res.ok || (json && json.success === false)) {
    const msg = json?.message || json?.title || (json?.errors ? Object.values(json.errors).flat().join(' ') : null) || `İstek başarısız (${res.status})`
    throw new ApiError(msg, res.status)
  }
  return json
}

export const http = {
  get: (p) => request('GET', p).then((r) => r.data),
  post: (p, b) => request('POST', p, b),
  put: (p, b) => request('PUT', p, b),
  del: (p) => request('DELETE', p),
  /** Çok parçalı form (kayıt). Demo modunda düz nesne olarak gider. */
  form: (p, obj) => {
    if (state.mode === 'demo') return request('POST', p, obj)
    const f = new FormData()
    Object.entries(obj).forEach(([k, v]) => v != null && v !== '' && f.append(k, String(v)))
    return request('POST', p, f, true)
  },
  /** Fotoğraf yükleme. file: { uri, name, type } (expo-image-picker sonucu). */
  upload: async (file) => {
    if (state.mode === 'demo') return (await loadMock()).mockUpload(file)
    const f = new FormData()
    f.append('file', { uri: file.uri, name: file.name || 'foto.jpg', type: file.type || 'image/jpeg' })
    return request('POST', '/uploads', f, true).then((r) => r.data)
  },
}

/** Sunucudaki dosya yolunu tam adrese çevirir (/uploads/... → https://.../uploads/...). */
export const fileUrl = (u) => (u && u.startsWith('/') && state.mode !== 'demo' ? `${state.apiUrl}${u}` : u)
