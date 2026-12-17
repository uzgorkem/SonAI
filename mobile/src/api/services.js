// Web uygulamasındaki frontend/src/api/services.js ile aynı uç noktalar.
import { http } from './client'

// API uç noktaları modül bazında. Backend'e yeni entity eklendiğinde buraya bir blok eklenir.
export const authApi = {
  demoUsers: () => http.get('/auth/demo-users'),
  demoLogin: (role, userId) => http.post('/auth/demo-login', { role, userId }).then((r) => r.data),
  login: (identifier, password) => http.post('/auth/login', { identifier, password }).then((r) => r.data),
  /** Çiftçi kaydı: ad, soyad, telefon, şifre (isteğe bağlı e-posta, ilçe). */
  register: (dto) => http.form('/auth/register', { role: 'Farmer', ...dto }).then((r) => r.data),
  /** Rol bazlı kayıt (multipart). Mühendis için "diploma" dosyası eklenir. */
}

export const fieldsApi = {
  list: () => http.get('/fields'),
  get: (id) => http.get(`/fields/${id}`),
  create: (dto) => http.post('/fields', dto),
  update: (id, dto) => http.put(`/fields/${id}`, dto),
  remove: (id) => http.del(`/fields/${id}`),
  activities: (id) => http.get(`/fields/${id}/activities`),
  addActivity: (id, dto) => http.post(`/fields/${id}/activities`, dto),
  updateActivity: (activityId, dto) => http.put(`/fields/activities/${activityId}`, dto),
  removeActivity: (activityId) => http.del(`/fields/activities/${activityId}`),
  reviewActivity: (activityId, status, note) => http.post(`/fields/activities/${activityId}/review`, { status, note: note || null }),
}

export const weatherApi = {
  byField: (fieldId) => http.get(`/weather/field/${fieldId}`),
  byCoords: (lat, lon) => http.get(`/weather?lat=${lat}&lon=${lon}`),
}

/** Tarla sağlığı: Sentinel-2 uydu verisi (haftalık). */
export const satelliteApi = {
  status: () => http.get('/satellite/status'),
  byField: (fieldId) => http.get(`/satellite/field/${fieldId}`),
  problems: () => http.get('/satellite/problems'),
  overview: () => http.get('/satellite/overview'),
}

export const alertsApi = {
  active: () => http.get('/alerts'),
  create: (dto) => http.post('/alerts', dto),
  remove: (id) => http.del(`/alerts/${id}`),
}

export const guideApi = { list: (crop) => http.get(`/diseaseguide${crop ? `?crop=${encodeURIComponent(crop)}` : ''}`) }

export const calcApi = {
  seedlings: (dto) => http.post('/calculators/seedlings', dto),
  fertArea: (dto) => http.post('/calculators/fertilizer/area', dto),
  fertNutrient: (dto) => http.post('/calculators/fertilizer/nutrient', dto),
}

export const aiApi = {
  analyze: (dto) => http.post('/aianalyses', dto).then((r) => r.data),
  list: () => http.get('/aianalyses'),
  get: (id) => http.get(`/aianalyses/${id}`),
}

export const questionsApi = {
  list: () => http.get('/questions'),
  create: (dto) => http.post('/questions', dto),
  answer: (id, answer) => http.post(`/questions/${id}/answer`, { answer }),
}

export const communityApi = {
  feed: (crop, district) => {
    const q = new URLSearchParams()
    if (crop) q.set('crop', crop)
    if (district) q.set('district', district)
    return http.get(`/community/posts?${q}`)
  },
  create: (dto) => http.post('/community/posts', dto),
  reply: (id, content) => http.post(`/community/posts/${id}/replies`, { content }),
}

export const usersApi = { farmers: () => http.get('/users/farmers'), me: () => http.get('/users/me') }
export const dashboardApi = { get: () => http.get('/dashboard') }
export const uploadApi = { photo: (file) => http.upload(file) }

// --- Reçete ve uygulama takibi ---
const qs = (o) => { const q = new URLSearchParams(); Object.entries(o).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && q.set(k, v)); const s = q.toString(); return s ? `?${s}` : '' }
export const productsApi = {
  list: (type, includeInactive = false) => http.get(`/products${qs({ type, includeInactive: includeInactive || undefined })}`),
  get: (id) => http.get(`/products/${id}`),
  create: (dto) => http.post('/products', dto),
  update: (id, dto) => http.put(`/products/${id}`, dto),
  remove: (id) => http.del(`/products/${id}`),
}
export const stocksApi = {
  list: (userId) => http.get(`/stocks${qs({ userId })}`),
  create: (dto) => http.post('/stocks', dto),
  update: (id, quantity) => http.put(`/stocks/${id}`, { quantity }),
  remove: (id) => http.del(`/stocks/${id}`),
}
export const prescriptionsApi = {
  list: (p = {}) => http.get(`/prescriptions${qs(p)}`),
  get: (id) => http.get(`/prescriptions/${id}`),
  check: (dto) => http.post('/prescriptions/check', dto).then((r) => r.data),
  create: (dto) => http.post('/prescriptions', dto),
  approve: (id) => http.post(`/prescriptions/${id}/approve`),
  cancel: (id) => http.post(`/prescriptions/${id}/cancel`),
  remove: (id) => http.del(`/prescriptions/${id}`),
  addApplication: (id, dto) => http.post(`/prescriptions/${id}/applications`, dto),
  saveAsTemplate: (id, name) => http.post(`/prescriptions/${id}/template`, { name }),
}
export const templatesApi = {
  list: (crop) => http.get(`/templates${qs({ crop })}`),
  create: (dto) => http.post('/templates', dto),
  remove: (id) => http.del(`/templates/${id}`),
}
export const auditApi = { list: (p = {}) => http.get(`/audit${qs(p)}`) }
export const complianceApi = {
  phi: (fieldId) => http.get(`/fields/${fieldId}/phi`),
  scorecard: (fieldId) => http.get(`/fields/${fieldId}/scorecard`),
}

export const cropsApi = {
  list: (fieldId) => http.get(`/crops${qs({ fieldId })}`),
  create: (dto) => http.post('/crops', dto),
  update: (id, dto) => http.put(`/crops/${id}`, dto),
  remove: (id) => http.del(`/crops/${id}`),
}
export const ingredientsApi = {
  list: () => http.get('/activeingredients'),
  create: (dto) => http.post('/activeingredients', dto),
  update: (id, dto) => http.put(`/activeingredients/${id}`, dto),
  remove: (id) => http.del(`/activeingredients/${id}`),
}

/** Çiftçi ↔ mühendis mesajlaşma. Anlık olaylar lib/chatSocket.js üzerinden gelir. */
export const chatApi = {
  contacts: () => http.get('/chat/contacts'),
  conversations: () => http.get('/chat/conversations'),
  conversation: (id) => http.get(`/chat/conversations/${id}`),
  open: (userId) => http.post(`/chat/open/${userId}`).then((r) => r.data),
  messages: (id, before) => http.get(`/chat/conversations/${id}/messages?take=40${before ? `&before=${before}` : ''}`),
  send: (id, dto) => http.post(`/chat/conversations/${id}/messages`, dto).then((r) => r.data),
  read: (id) => http.post(`/chat/conversations/${id}/read`),
  shareables: (id) => http.get(`/chat/conversations/${id}/shareables`),
  unread: () => http.get('/chat/unread'),
}

/** Takip sistemi: çiftçi mühendisi takip eder, mühendis onaylar. */
export const followsApi = {
  engineers: () => http.get('/follows/engineers'),
  mine: (status) => http.get(`/follows${status ? `?status=${status}` : ''}`),
  pendingCount: () => http.get('/follows/pending-count'),
  request: (engineerId, note) => http.post('/follows', { engineerId, note: note || null }),
  approve: (id) => http.post(`/follows/${id}/approve`),
  reject: (id) => http.post(`/follows/${id}/reject`),
  remove: (id) => http.del(`/follows/${id}`),
}

/** İl / ilçe / mahalle-köy ve harita noktası. */
export const geoApi = {
  cities: () => http.get('/geo/cities'),
  districts: (city) => http.get(`/geo/cities/${city}/districts`),
  neighbourhoods: (city, district) => http.get(`/geo/cities/${city}/districts/${encodeURIComponent(district)}/neighbourhoods`),
  locate: (city, district, neighbourhood) => http.get(`/geo/locate?city=${city}${district ? `&district=${encodeURIComponent(district)}` : ''}${neighbourhood ? `&neighbourhood=${encodeURIComponent(neighbourhood)}` : ''}`),
}

/** Kategorili forum (Topluluk). */
export const forumApi = {
  categories: () => http.get('/forum/categories'),
  addCategory: (dto) => http.post('/forum/categories', dto),
  updateCategory: (id, dto) => http.put(`/forum/categories/${id}`, dto),
  deleteCategory: (id) => http.del(`/forum/categories/${id}`),
  topics: ({ categoryId, q, mine, page = 1 } = {}) => http.get(`/forum/topics?page=${page}${categoryId ? `&categoryId=${categoryId}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}${mine ? '&mine=true' : ''}`),
  topic: (id) => http.get(`/forum/topics/${id}`),
  create: (dto) => http.post('/forum/topics', dto),
  update: (id, dto) => http.put(`/forum/topics/${id}`, dto),
  remove: (id) => http.del(`/forum/topics/${id}`),
  moderate: (id, dto) => http.post(`/forum/topics/${id}/moderate`, dto),
  reply: (id, body) => http.post(`/forum/topics/${id}/replies`, { body }),
  updateReply: (id, body) => http.put(`/forum/replies/${id}`, { body }),
  deleteReply: (id) => http.del(`/forum/replies/${id}`),
  hideReply: (id, hidden) => http.post(`/forum/replies/${id}/hide?hidden=${hidden}`),
  accept: (id) => http.post(`/forum/replies/${id}/accept`),
}

export const adminApi = {
  stats: () => http.get('/admin/stats'),
  users: (q) => http.get(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`),
}

/** Hal (toptancı) sebze-meyve fiyatları. */
export const marketApi = {
  sources: () => http.get('/marketprices/sources'),
  latest: (city) => http.get(`/marketprices/${city}`),
}

/** Takvim: hatırlatıcılar + reçete son günleri + destek/sigorta tarihleri. */
export const calendarApi = {
  list: (from, to) => http.get(`/calendar${from ? `?from=${from}&to=${to}` : ''}`),
  reminders: () => http.get('/calendar/reminders'),
  add: (dto) => http.post('/calendar/reminders', dto),
  update: (id, dto) => http.put(`/calendar/reminders/${id}`, dto),
  done: (id, log = false) => http.post(`/calendar/reminders/${id}/done${log ? '?log=true' : ''}`),
  undone: (id) => http.del(`/calendar/reminders/${id}/done`),
  remove: (id) => http.del(`/calendar/reminders/${id}`),
}

/** Destek, hibe ve tarım sigortası (TARSİM) programları; uygunluk ön kontrolü. */
export const supportApi = {
  list: (kind, all = false) => http.get(`/supportprograms?${kind ? `kind=${kind}&` : ''}${all ? 'all=true' : ''}`),
  get: (id) => http.get(`/supportprograms/${id}`),
  create: (dto) => http.post('/supportprograms', dto),
  update: (id, dto) => http.put(`/supportprograms/${id}`, dto),
  remove: (id) => http.del(`/supportprograms/${id}`),
  profile: () => http.get('/supportprograms/profile'),
  setProfile: (dto) => http.put('/supportprograms/profile', dto),
}

export const insuranceApi = {
  overview: () => http.get('/insurance'),
  add: (dto) => http.post('/insurance/policies', dto),
  update: (id, dto) => http.put(`/insurance/policies/${id}`, dto),
  remove: (id) => http.del(`/insurance/policies/${id}`),
}

/** Telefon bildirimleri (Web Push). */
export const pushApi = {
  key: () => http.get('/push/key'),
  subscribe: (dto) => http.post('/push/subscribe', dto),
  unsubscribe: (endpoint) => http.post('/push/unsubscribe', { endpoint, p256dh: '', auth: '' }),
  test: () => http.post('/push/test'),
}
