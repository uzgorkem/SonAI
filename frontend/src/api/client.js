// Tek HTTP istemcisi. Arayüz değişse bile API sözleşmesi burada toplanır.
import { mockRequest, mockUpload } from './mock'

// Render'da yalnızca servis adresi (sonai-api.onrender.com) verilebilir; https:// eklenir.
const RAW_BASE = import.meta.env.VITE_API_URL || ''
const BASE = RAW_BASE && !/^https?:\/\//.test(RAW_BASE) ? `https://${RAW_BASE}` : RAW_BASE.replace(/\/$/, '')
export const DEMO = import.meta.env.VITE_DEMO === '1'
const TOKEN_KEY = 'sonai.token'

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: (t) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY) } catch { /* yok */ } },
}

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

async function request(method, path, body, isForm = false) {
  if (DEMO) {
    // Önizlemede FormData düz nesneye çevrilir; dosyalar için sadece ad/boyut/tür tutulur.
    if (isForm && body instanceof FormData) {
      const o = {}
      for (const [k, v] of body.entries()) o[k] = v instanceof File ? { name: v.name, size: v.size, type: v.type } : v
      body = o
    }
    try { return await mockRequest(method, path, body) } catch (e) {
      if (e.status === 401) window.dispatchEvent(new Event('sonai:logout'))
      throw new ApiError(e.message, e.status)
    }
  }
  const headers = {}
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !isForm) headers['Content-Type'] = 'application/json'
  const res = await fetch(`${BASE}/api/v1${path}`, {
    method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  })
  let json = null
  try { json = await res.json() } catch { /* boş yanıt */ }
  if (res.status === 401) { tokenStore.set(null); window.dispatchEvent(new Event('sonai:logout')) }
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
  form: (p, formData) => request('POST', p, formData, true),
  /** Yetkili dosya indirme (ör. diploma). */
  blob: async (p) => {
    const res = await fetch(`${BASE}/api/v1${p}`, { headers: { Authorization: `Bearer ${tokenStore.get()}` } })
    if (!res.ok) throw new ApiError('Dosya açılamadı.', res.status)
    return res.blob()
  },
  upload: (file) => { if (DEMO) return mockUpload(file); const f = new FormData(); f.append('file', file); return request('POST', '/uploads', f, true).then((r) => r.data) },
}

export const fileUrl = (u) => (u && u.startsWith('/') && !DEMO ? `${BASE}${u}` : u)
