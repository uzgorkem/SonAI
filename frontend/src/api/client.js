// Tek HTTP istemcisi. Arayüz değişse bile API sözleşmesi burada toplanır.
const BASE = import.meta.env.VITE_API_URL || ''
const TOKEN_KEY = 'sonai.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)),
}

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

async function request(method, path, body, isForm = false) {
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
  upload: (file) => { const f = new FormData(); f.append('file', file); return request('POST', '/uploads', f, true).then((r) => r.data) },
}

export const fileUrl = (u) => (u && u.startsWith('/') ? `${BASE}${u}` : u)
