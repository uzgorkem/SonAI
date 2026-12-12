import { http } from './client'

// API uç noktaları modül bazında. Backend'e yeni entity eklendiğinde buraya bir blok eklenir.
export const authApi = {
  demoUsers: () => http.get('/auth/demo-users'),
  demoLogin: (role, userId) => http.post('/auth/demo-login', { role, userId }).then((r) => r.data),
  login: (email, password) => http.post('/auth/login', { email, password }).then((r) => r.data),
}

export const fieldsApi = {
  list: () => http.get('/fields'),
  get: (id) => http.get(`/fields/${id}`),
  create: (dto) => http.post('/fields', dto),
  update: (id, dto) => http.put(`/fields/${id}`, dto),
  remove: (id) => http.del(`/fields/${id}`),
  activities: (id) => http.get(`/fields/${id}/activities`),
  addActivity: (id, dto) => http.post(`/fields/${id}/activities`, dto),
}

export const weatherApi = {
  byField: (fieldId) => http.get(`/weather/field/${fieldId}`),
  byCoords: (lat, lon) => http.get(`/weather?lat=${lat}&lon=${lon}`),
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

export const usersApi = { farmers: () => http.get('/users/farmers') }
export const dashboardApi = { get: () => http.get('/dashboard') }
export const uploadApi = { photo: (file) => http.upload(file) }
