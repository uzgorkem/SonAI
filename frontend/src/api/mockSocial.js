// Takip sistemi, il/ilçe/mahalle, forum ve yönetici panelinin önizleme taklidi. Kurallar backend ile aynıdır.
import TR from './trAdminDemo.json'
import { chatBus } from './mockChat'

const emit = (type, userIds, data) => chatBus.dispatchEvent(new CustomEvent('chat', { detail: { type, userIds, data } }))
const now = () => new Date().toISOString()
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()
const trLower = (s) => s.toLocaleLowerCase('tr-TR')

// Önizlemede dış servis yok: il merkezleri ve Ankara ilçelerinin yaklaşık merkezleri.
const CITY_CENTER = { '06': [39.933, 32.86], 34: [41.008, 28.978], 35: [38.424, 27.143], 16: [40.189, 29.061], 42: [37.867, 32.483], '01': [37.0, 35.321], '07': [36.897, 30.713], 26: [39.777, 30.521], 38: [38.731, 35.479], 71: [39.847, 33.515] }
const ANKARA = { Polatlı: [39.58, 32.15], Haymana: [39.43, 32.5], Beypazarı: [40.17, 31.92], Ayaş: [40.02, 32.35], Çubuk: [40.24, 33.03], Kalecik: [40.1, 33.41], Gölbaşı: [39.79, 32.81], Nallıhan: [40.19, 31.35], Sincan: [39.97, 32.58], Elmadağ: [39.92, 33.23], Çankaya: [39.9, 32.86], Keçiören: [39.98, 32.87], Yenimahalle: [39.97, 32.8], Etimesgut: [39.95, 32.67], Mamak: [39.93, 32.92], Altındağ: [39.95, 32.88], Pursaklar: [40.04, 32.9], Akyurt: [40.13, 33.09], Kahramankazan: [40.21, 32.68], Kızılcahamam: [40.47, 32.65], Çamlıdere: [40.49, 32.47], Güdül: [40.21, 32.25], Bala: [39.55, 33.12], Evren: [39.02, 33.81], Şereflikoçhisar: [38.94, 33.54] }
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

export function seedSocial(db) {
  let changed = false
  if (!db.users.some((u) => u.role === 'Admin')) {
    db.users.push({ id: 90, fullName: 'Sistem Yöneticisi', firstName: 'Sistem', lastName: 'Yöneticisi', email: 'yonetici@sonai.app', role: 'Admin', district: null, village: null, phone: null, city: 'Ankara' })
    changed = true
  }
  if (!db.follows) {
    const eng = db.users.find((u) => u.role === 'Engineer')
    const farmers = db.users.filter((u) => u.role === 'Farmer' && u.email?.endsWith('@sonai.app'))
    db.follows = farmers.map((f, i) => {
      const pending = i === farmers.length - 1
      return { id: i + 1, farmerId: f.id, engineerId: eng.id, status: pending ? 'Bekliyor' : 'Onaylandi', note: pending ? 'Merhaba, arazilerim için danışmanlık almak istiyorum.' : null, createdAt: ago(pending ? 2 : 720), respondedAt: pending ? null : ago(700) }
    })
    changed = true
  }
  if (!db.forum) {
    const C = (id, name, description, icon, sortOrder) => ({ id, name, description, icon, sortOrder, isActive: true })
    const cats = [C(1, 'Hastalık ve Zararlılar', 'Belirti, teşhis ve mücadele yöntemleri', 'bug', 1), C(2, 'Gübreleme ve Toprak', 'Toprak analizi, gübre seçimi ve dozlar', 'sprout', 2),
      C(3, 'Sulama', 'Damla, yağmurlama ve su yönetimi', 'droplets', 3), C(4, 'Tohum ve Çeşit', 'Çeşit önerileri, ekim zamanı ve sıklığı', 'wheat', 4),
      C(5, 'Makine ve Ekipman', 'Traktör, pülverizatör ve bakım', 'tractor', 5), C(6, 'Pazar ve Fiyatlar', 'Ürün fiyatları, satış ve destekler', 'store', 6), C(7, 'Genel Sohbet', 'Diğer her şey', 'message', 7)]
    let id = 0, rid = 0
    const topics = (db.posts ?? []).map((p) => {
      const first = p.content.split('\n')[0].trim()
      return { id: ++id, categoryId: p.crop ? 1 : 7, userId: p.userId, title: first.length > 80 ? first.slice(0, 77) + '…' : first, body: p.content, photoUrl: p.photoUrl ?? null, crop: p.crop ?? null,
        isPinned: false, isLocked: false, isHidden: false, viewCount: 3 + id * 4, createdAt: p.createdAt, updatedAt: null,
        lastActivityAt: p.replies?.length ? p.replies.at(-1).createdAt : p.createdAt,
        replies: (p.replies ?? []).map((r) => ({ id: ++rid, userId: r.userId, body: r.content, isHidden: false, isAccepted: !!r.isEngineerApproved, createdAt: r.createdAt, updatedAt: null })) }
    })
    const eng = db.users.find((u) => u.role === 'Engineer')
    topics.push({ id: ++id, categoryId: 3, userId: db.users.find((u) => u.role === 'Farmer').id, title: 'Damla sulamada hortum aralığı kaç olmalı?', body: 'Domates için damla sistemi kuracağım. Hortumlar arası ve damlatıcı aralığı ne olmalı?', photoUrl: null, crop: 'Domates',
      isPinned: false, isLocked: false, isHidden: false, viewCount: 21, createdAt: ago(30), updatedAt: null, lastActivityAt: ago(5),
      replies: [{ id: ++rid, userId: eng.id, body: 'Çift sıra dikimde sıra arası 140-150 cm, damlatıcı aralığı 30-40 cm uygundur. Toprağınız kumluysa 20-30 cm seçin.', isHidden: false, isAccepted: true, createdAt: ago(5), updatedAt: null }] })
    topics.push({ id: ++id, categoryId: 7, userId: 90, title: 'Forum kuralları', body: 'Saygılı olalım, ilaç önerilerinde mutlaka ruhsatlı ürün ve dozları paylaşalım. Reklam içerikleri kaldırılır.', photoUrl: null, crop: null,
      isPinned: true, isLocked: true, isHidden: false, viewCount: 64, createdAt: ago(800), updatedAt: null, lastActivityAt: ago(800), replies: [] })
    db.forum = { categories: cats, topics, seq: 1000 }
    changed = true
  }
  return changed
}

// Önizleme: İzmir hal bülteninden örnek satırlar (gerçek kurulumda İzmir Büyükşehir açık verisinden canlı gelir).
const HAL = [
  ['Armut Deveci', 'Meyve', 'kg', 35, 70], ['Elma Starking', 'Meyve', 'kg', 20, 40], ['Mandalina', 'Meyve', 'kg', 12, 25], ['Portakal', 'Meyve', 'kg', 15, 28],
  ['Limon', 'Meyve', 'kg', 18, 35], ['Muz Yerli', 'Meyve', 'kg', 45, 75], ['Nar', 'Meyve', 'kg', 25, 45], ['Kivi', 'Meyve', 'kg', 40, 70], ['Ayva', 'Meyve', 'kg', 25, 45],
  ['Domates', 'Sebze', 'kg', 20, 40], ['Salatalık', 'Sebze', 'kg', 25, 50], ['Biber Sivri', 'Sebze', 'kg', 40, 80], ['Patlıcan', 'Sebze', 'kg', 30, 55], ['Patates', 'Sebze', 'kg', 12, 22],
  ['Soğan Kuru', 'Sebze', 'kg', 10, 18], ['Havuç', 'Sebze', 'kg', 12, 22], ['Ispanak', 'Sebze', 'kg', 20, 35], ['Pırasa', 'Sebze', 'kg', 15, 28], ['Karnabahar', 'Sebze', 'adet', 30, 60],
  ['Lahana Beyaz', 'Sebze', 'kg', 8, 15], ['Marul', 'Sebze', 'adet', 15, 30], ['Maydanoz', 'Sebze', 'bağ', 5, 10], ['Ananas', 'İthal', 'adet', 120, 180], ['Avokado', 'İthal', 'kg', 150, 260],
]
const lastWorkday = () => { const d = new Date(); do d.setDate(d.getDate() - 1); while (d.getDay() === 0 || d.getDay() === 6); return d.toISOString().slice(0, 10) }

export function socialRoutes(c) {
  const { ok, fail, me, user, persist, canSee } = c
  const db = () => c.db()
  const role = () => me().role
  const isAdmin = () => role() === 'Admin', isEng = () => role() === 'Engineer'
  const F = () => db().forum
  const nid = () => ++F().seq

  // ---------- takip ----------
  const followDto = (l) => {
    const f = user(l.farmerId), e = user(l.engineerId), okd = l.status === 'Onaylandi'
    const fields = okd ? db().fields.filter((x) => x.userId === l.farmerId) : null
    return { id: l.id, farmerId: f.id, farmerName: f.fullName, farmerDistrict: f.district ?? null, farmerVillage: f.village ?? null, farmerPhone: okd || !isEng() ? f.phone : null,
      fieldCount: fields?.length ?? null, totalDecare: fields ? fields.reduce((a, x) => a + x.areaDecare, 0) : null,
      engineerId: e.id, engineerName: e.fullName, engineerCompany: e.companyName ?? null, status: l.status, note: l.note, requestedAt: l.createdAt, respondedAt: l.respondedAt }
  }
  const sortF = (a, b) => ['Bekliyor', 'Onaylandi', 'Reddedildi'].indexOf(a.status) - ['Bekliyor', 'Onaylandi', 'Reddedildi'].indexOf(b.status) || b.createdAt.localeCompare(a.createdAt)
  const myLink = (id) => db().follows.find((l) => l.id === +id && (l.farmerId === me().id || l.engineerId === me().id)) || fail('Kayıt bulunamadı.', 404)
  const respond = (id, status, message) => {
    const l = db().follows.find((x) => x.id === +id && x.engineerId === me().id) || fail('Kayıt bulunamadı.', 404)
    if (l.status === 'Onaylandi' && status === 'Reddedildi') fail('Onaylı bağlantı reddedilemez; bağlantıyı kaldırın.')
    l.status = status; l.respondedAt = now(); persist()
    emit('follow', [l.farmerId], { type: status === 'Onaylandi' ? 'approved' : 'rejected', id: l.id, engineerName: me().fullName })
    return ok(followDto(l), message)
  }

  // ---------- forum ----------
  const author = (id) => { const u = user(id); return { id: u?.id ?? 0, name: u?.fullName ?? 'Silinmiş kullanıcı', role: u?.role ?? 'Farmer', companyName: u?.companyName ?? null, district: u?.district ?? null } }
  const canWrite = () => !isAdmin()
  const catOf = (id) => F().categories.find((x) => x.id === id)
  const visibleTopics = () => F().topics.filter((t) => isAdmin() || (!t.isHidden && catOf(t.categoryId)?.isActive))
  const visReplies = (t) => t.replies.filter((r) => isAdmin() || !r.isHidden)
  const catDto = (k) => {
    const ts = F().topics.filter((t) => t.categoryId === k.id && (isAdmin() || !t.isHidden))
    const last = [...ts].sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt))[0]
    return { ...k, topicCount: ts.length, replyCount: ts.reduce((a, t) => a + visReplies(t).length, 0), lastActivityAt: last?.lastActivityAt ?? null, lastTopicTitle: last?.title ?? null }
  }
  const listItem = (t) => {
    const rs = visReplies(t)
    return { id: t.id, categoryId: t.categoryId, categoryName: catOf(t.categoryId)?.name, title: t.title, excerpt: t.body.replace(/\s+/g, ' ').slice(0, 160), author: author(t.userId),
      replyCount: rs.length, viewCount: t.viewCount, isPinned: t.isPinned, isLocked: t.isLocked, isHidden: t.isHidden, isSolved: rs.some((r) => r.isAccepted),
      hasEngineerReply: rs.some((r) => user(r.userId)?.role === 'Engineer'), crop: t.crop, createdAt: t.createdAt, lastActivityAt: t.lastActivityAt }
  }
  const topicDto = (t) => ({
    id: t.id, categoryId: t.categoryId, categoryName: catOf(t.categoryId)?.name, title: t.title, body: t.body, photoUrl: t.photoUrl, crop: t.crop, author: author(t.userId),
    isPinned: t.isPinned, isLocked: t.isLocked, isHidden: t.isHidden, viewCount: t.viewCount, createdAt: t.createdAt, updatedAt: t.updatedAt,
    replies: [...visReplies(t)].sort((a, b) => b.isAccepted - a.isAccepted || a.createdAt.localeCompare(b.createdAt))
      .map((r) => ({ id: r.id, author: author(r.userId), body: r.body, isAccepted: r.isAccepted, isHidden: r.isHidden, createdAt: r.createdAt, updatedAt: r.updatedAt, canEdit: r.userId === me().id || isAdmin() })),
    canEdit: t.userId === me().id || isAdmin(), canModerate: isAdmin(), canAccept: canWrite() && (t.userId === me().id || isEng()), canReply: canWrite() && !t.isLocked,
  })
  const getTopic = (id) => visibleTopics().find((t) => t.id === +id) || fail('Kayıt bulunamadı.', 404)
  const findReply = (id) => { for (const t of F().topics) { const r = t.replies.find((x) => x.id === +id); if (r) return [t, r] } fail('Kayıt bulunamadı.', 404) }
  const validateTopic = (b) => {
    if ((b.title?.trim().length ?? 0) < 5 || b.title.trim().length > 150) fail('Başlık 5-150 karakter olmalıdır.')
    if ((b.body?.trim().length ?? 0) < 10 || b.body.trim().length > 5000) fail('Konu metni 10-5000 karakter olmalıdır.')
  }
  const validateCat = (b, id) => {
    if (!isAdmin()) fail('Bu kayıt üzerinde yetkiniz yok.', 403)
    const n = b.name?.trim() ?? ''
    if (n.length < 2 || n.length > 60) fail('Kategori adı 2-60 karakter olmalıdır.')
    if (F().categories.some((k) => k.id !== id && trLower(k.name) === trLower(n))) fail('Bu adla bir kategori zaten var.')
  }
  const adminOnly = () => { if (!isAdmin()) fail('Bu kayıt üzerinde yetkiniz yok.', 403) }

  return [
    // hal fiyatları
    ['GET', /^\/marketprices\/sources$/, () => ok([{ cityCode: '35', cityName: 'İzmir', source: 'İzmir Büyükşehir Belediyesi Açık Veri (önizlemede örnek)', sourceUrl: 'https://acikveri.bizizmir.com/tr/dataset/sebze-ve-meyve-hal-fiyatlari' }])],
    ['GET', /^\/marketprices\/(\w+)$/, ([city]) => {
      if (city !== '35') fail('Bu il için hal fiyatı kaynağı yok.')
      return ok({ cityCode: '35', cityName: 'İzmir', date: lastWorkday(), source: 'İzmir Büyükşehir Belediyesi Açık Veri (önizlemede örnek)', sourceUrl: 'https://acikveri.bizizmir.com/tr/dataset/sebze-ve-meyve-hal-fiyatlari', fetchedAt: now(),
        items: HAL.map(([name, type, unit, min, max]) => ({ name, type, unit, min, max, average: (min + max) / 2 })).sort((a, b) => a.name.localeCompare(b.name, 'tr')) })
    }],
    // takip
    ['GET', /^\/follows\/engineers$/, () => ok(db().users.filter((u) => u.role === 'Engineer').sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr')).map((e) => {
      const l = role() === 'Farmer' ? db().follows.find((x) => x.farmerId === me().id && x.engineerId === e.id) : null
      return { userId: e.id, name: e.fullName, companyName: e.companyName ?? null, district: e.district ?? null, city: e.city ?? null,
        followerCount: db().follows.filter((x) => x.engineerId === e.id && x.status === 'Onaylandi').length, followId: l?.id ?? null, status: l?.status ?? null }
    }))],
    ['GET', /^\/follows\/pending-count$/, () => ok(isEng() ? db().follows.filter((l) => l.engineerId === me().id && l.status === 'Bekliyor').length : 0)],
    ['GET', /^\/follows$/, (_, __, q) => ok(db().follows.filter((l) => (isEng() ? l.engineerId : l.farmerId) === me().id && (!q.get('status') || l.status === q.get('status'))).sort(sortF).map(followDto))],
    ['POST', /^\/follows$/, (_, b) => {
      if (role() !== 'Farmer') fail('Takip isteğini çiftçiler gönderir.', 403)
      const e = db().users.find((u) => u.id === +b.engineerId && u.role === 'Engineer') || fail('Mühendis bulunamadı.')
      let l = db().follows.find((x) => x.farmerId === me().id && x.engineerId === e.id)
      if (l && l.status !== 'Reddedildi') fail(l.status === 'Onaylandi' ? 'Bu mühendisi zaten takip ediyorsunuz.' : 'İsteğiniz onay bekliyor.')
      if (l) Object.assign(l, { status: 'Bekliyor', note: b.note?.trim() || null, respondedAt: null, createdAt: now() })
      else { l = { id: Math.max(0, ...db().follows.map((x) => x.id)) + 1, farmerId: me().id, engineerId: e.id, status: 'Bekliyor', note: b.note?.trim() || null, createdAt: now(), respondedAt: null }; db().follows.push(l) }
      persist(); emit('follow', [e.id], { type: 'request', id: l.id, farmerName: me().fullName })
      return ok(followDto(l), 'Takip isteği gönderildi. Mühendis onayladığında verilerinizi görebilecek.')
    }],
    ['POST', /^\/follows\/(\d+)\/approve$/, ([id]) => { if (!isEng()) fail('Yetkiniz yok.', 403); return respond(id, 'Onaylandi', 'Bağlantı onaylandı. Çiftçinin verilerini artık görebilirsiniz.') }],
    ['POST', /^\/follows\/(\d+)\/reject$/, ([id]) => { if (!isEng()) fail('Yetkiniz yok.', 403); return respond(id, 'Reddedildi', 'İstek reddedildi.') }],
    ['DELETE', /^\/follows\/(\d+)$/, ([id]) => {
      const l = myLink(id); db().follows = db().follows.filter((x) => x !== l); persist()
      emit('follow', [l.farmerId === me().id ? l.engineerId : l.farmerId], { type: 'removed', id: l.id })
      return ok(null, l.farmerId === me().id ? 'Takip bırakıldı.' : 'Bağlantı kaldırıldı.')
    }],

    // il / ilçe / mahalle
    ['GET', /^\/geo\/cities$/, () => ok([...TR.cities].sort((a, b) => a.name.localeCompare(b.name, 'tr')))],
    ['GET', /^\/geo\/cities\/(\d+)\/districts$/, ([code]) => ok([...(TR.districts[code] ?? fail('İl bulunamadı.'))].sort((a, b) => a.localeCompare(b, 'tr')))],
    ['GET', /^\/geo\/cities\/(\d+)\/districts\/([^/]+)\/neighbourhoods$/, ([code, dist]) => {
      const d = decodeURIComponent(dist)
      if (!TR.districts[code]?.includes(d)) fail('İlçe bulunamadı.')
      return ok(code === '06' ? TR.n06[d] : [`${d} Merkez Mahallesi`, 'Cumhuriyet Mahallesi', 'Yeni Mahalle', 'Önizlemede yalnızca Ankara mahalleleri var'])
    }],
    ['GET', /^\/geo\/locate$/, (_, __, q) => {
      const code = q.get('city'), dist = q.get('district'), nb = q.get('neighbourhood')
      if (!TR.districts[code]) fail('İl bulunamadı.')
      const cc = CITY_CENTER[code] ?? CITY_CENTER[+code] ?? [39.0, 35.0]
      if (!dist) return ok({ latitude: cc[0], longitude: cc[1], zoom: 9, level: 'il', exact: true })
      const dc = code === '06' ? ANKARA[dist] : null
      if (!dc) return ok({ latitude: cc[0], longitude: cc[1], zoom: 9, level: 'il', exact: false })
      if (!nb) return ok({ latitude: dc[0], longitude: dc[1], zoom: 12, level: 'ilce', exact: true })
      // Önizlemede mahalle noktası ilçe merkezi çevresinde temsilîdir.
      const h = hash(nb)
      return ok({ latitude: dc[0] + ((h % 200) - 100) / 1500, longitude: dc[1] + (((h >> 8) % 200) - 100) / 1200, zoom: 14, level: 'mahalle', exact: true })
    }],

    // forum
    ['GET', /^\/forum\/categories$/, () => ok(F().categories.filter((k) => isAdmin() || k.isActive).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'tr')).map(catDto))],
    ['POST', /^\/forum\/categories$/, (_, b) => { validateCat(b); const k = { id: nid(), name: b.name.trim(), description: b.description?.trim() || null, icon: b.icon || 'message', sortOrder: +b.sortOrder || 0, isActive: b.isActive ?? true }; F().categories.push(k); persist(); return ok(catDto(k), 'Kategori eklendi.') }],
    ['PUT', /^\/forum\/categories\/(\d+)$/, ([id], b) => { validateCat(b, +id); const k = catOf(+id) || fail('Kayıt bulunamadı.', 404); Object.assign(k, { name: b.name.trim(), description: b.description?.trim() || null, icon: b.icon || k.icon, sortOrder: +b.sortOrder || 0, isActive: b.isActive ?? true }); persist(); return ok(catDto(k), 'Kategori güncellendi.') }],
    ['DELETE', /^\/forum\/categories\/(\d+)$/, ([id]) => {
      adminOnly(); const k = catOf(+id) || fail('Kayıt bulunamadı.', 404)
      if (F().topics.some((t) => t.categoryId === k.id)) { k.isActive = false; persist(); return ok(null, 'Kategoride konu olduğu için silinmedi, pasife alındı.') }
      F().categories = F().categories.filter((x) => x !== k); persist(); return ok(null, 'Kategori silindi.')
    }],
    ['GET', /^\/forum\/topics$/, (_, __, q) => {
      const page = Math.max(1, +(q.get('page') || 1)), term = q.get('q') ? trLower(q.get('q')) : null
      const list = visibleTopics().filter((t) => (!q.get('categoryId') || t.categoryId === +q.get('categoryId')) && (q.get('mine') !== 'true' || t.userId === me().id)
        && (!term || trLower(t.title).includes(term) || trLower(t.body).includes(term)))
        .sort((a, b) => b.isPinned - a.isPinned || b.lastActivityAt.localeCompare(a.lastActivityAt))
      return ok({ items: list.slice((page - 1) * 20, page * 20).map(listItem), total: list.length, page, pageSize: 20 })
    }],
    ['GET', /^\/forum\/topics\/(\d+)$/, ([id]) => { const t = getTopic(id); t.viewCount++; persist(); return ok(topicDto(t)) }],
    ['POST', /^\/forum\/topics$/, (_, b) => {
      if (!canWrite()) fail('Konuları çiftçiler ve mühendisler açar.', 403)
      validateTopic(b); const k = catOf(+b.categoryId); if (!k?.isActive) fail('Kategori bulunamadı.')
      const t = { id: nid(), categoryId: k.id, userId: me().id, title: b.title.trim(), body: b.body.trim(), photoUrl: b.photoUrl || null, crop: b.crop?.trim() || null, isPinned: false, isLocked: false, isHidden: false, viewCount: 0, createdAt: now(), updatedAt: null, lastActivityAt: now(), replies: [] }
      F().topics.push(t); persist(); return ok(topicDto(t), 'Konu açıldı.')
    }],
    ['PUT', /^\/forum\/topics\/(\d+)$/, ([id], b) => {
      const t = F().topics.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404)
      if (t.userId !== me().id && !isAdmin()) fail('Bu kayıt üzerinde yetkiniz yok.', 403)
      validateTopic(b); Object.assign(t, { categoryId: +b.categoryId, title: b.title.trim(), body: b.body.trim(), crop: b.crop?.trim() || null, updatedAt: now() }); persist()
      return ok(topicDto(t), 'Konu güncellendi.')
    }],
    ['DELETE', /^\/forum\/topics\/(\d+)$/, ([id]) => {
      const t = F().topics.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404)
      if (!isAdmin()) { if (t.userId !== me().id) fail('Bu kayıt üzerinde yetkiniz yok.', 403); if (t.replies.length) fail('Yanıt almış konu silinemez; yöneticiden gizlemesini isteyebilirsiniz.') }
      F().topics = F().topics.filter((x) => x !== t); persist(); return ok(null, 'Konu silindi.')
    }],
    ['POST', /^\/forum\/topics\/(\d+)\/moderate$/, ([id], b) => {
      adminOnly(); const t = F().topics.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404)
      ;['isPinned', 'isLocked', 'isHidden'].forEach((k) => { if (typeof b[k] === 'boolean') t[k] = b[k] }); persist(); return ok(topicDto(t), 'Konu güncellendi.')
    }],
    ['POST', /^\/forum\/topics\/(\d+)\/replies$/, ([id], b) => {
      if (!canWrite()) fail('Yanıtları çiftçiler ve mühendisler yazar.', 403)
      const t = getTopic(id); if (t.isLocked) fail('Konu kilitli, yanıt yazılamaz.')
      const body = b.body?.trim() ?? ''; if (body.length < 2 || body.length > 3000) fail('Yanıt 2-3000 karakter olmalıdır.')
      t.replies.push({ id: nid(), userId: me().id, body, isHidden: false, isAccepted: false, createdAt: now(), updatedAt: null }); t.lastActivityAt = now(); persist()
      return ok(topicDto(t), 'Yanıt gönderildi.')
    }],
    ['PUT', /^\/forum\/replies\/(\d+)$/, ([id], b) => {
      const [t, r] = findReply(id); if (r.userId !== me().id && !isAdmin()) fail('Bu kayıt üzerinde yetkiniz yok.', 403)
      const body = b.body?.trim() ?? ''; if (body.length < 2 || body.length > 3000) fail('Yanıt 2-3000 karakter olmalıdır.')
      r.body = body; r.updatedAt = now(); persist(); return ok(topicDto(t), 'Yanıt güncellendi.')
    }],
    ['DELETE', /^\/forum\/replies\/(\d+)$/, ([id]) => {
      const [t, r] = findReply(id); if (r.userId !== me().id && !isAdmin()) fail('Bu kayıt üzerinde yetkiniz yok.', 403)
      t.replies = t.replies.filter((x) => x !== r); persist(); return ok(topicDto(t), 'Yanıt silindi.')
    }],
    ['POST', /^\/forum\/replies\/(\d+)\/hide$/, ([id], _, q) => {
      adminOnly(); const [t, r] = findReply(id); r.isHidden = q.get('hidden') !== 'false'; if (r.isHidden) r.isAccepted = false; persist()
      return ok(topicDto(t), r.isHidden ? 'Yanıt gizlendi.' : 'Yanıt görünür yapıldı.')
    }],
    ['POST', /^\/forum\/replies\/(\d+)\/accept$/, ([id]) => {
      const [t, r] = findReply(id)
      if (!canWrite() || (t.userId !== me().id && !isEng())) fail('Çözümü konu sahibi ya da bir mühendis işaretler.', 403)
      r.isAccepted = !r.isAccepted; persist(); return ok(topicDto(t), r.isAccepted ? 'Çözüm olarak işaretlendi.' : 'Çözüm işareti kaldırıldı.')
    }],

    // yönetici
    ['GET', /^\/admin\/stats$/, () => {
      adminOnly(); const u = db().users
      return ok({ farmers: u.filter((x) => x.role === 'Farmer').length, engineers: u.filter((x) => x.role === 'Engineer').length, admins: u.filter((x) => x.role === 'Admin').length,
        fields: db().fields.length, topics: F().topics.length, replies: F().topics.reduce((a, t) => a + t.replies.length, 0),
        hiddenItems: F().topics.filter((t) => t.isHidden).length + F().topics.reduce((a, t) => a + t.replies.filter((r) => r.isHidden).length, 0),
        conversations: db().conversations?.length ?? 0, messages: db().messages?.length ?? 0, pendingFollows: db().follows.filter((l) => l.status === 'Bekliyor').length })
    }],
    ['GET', /^\/admin\/users$/, (_, __, q) => {
      adminOnly(); const term = q.get('q') ? trLower(q.get('q')) : null
      return ok(db().users.filter((u) => !term || trLower(u.fullName).includes(term) || (u.phone ?? '').includes(term))
        .sort((a, b) => ['Farmer', 'Engineer', 'Admin'].indexOf(a.role) - ['Farmer', 'Engineer', 'Admin'].indexOf(b.role) || a.fullName.localeCompare(b.fullName, 'tr'))
        .map((u) => ({ id: u.id, fullName: u.fullName, role: u.role, phone: u.phone ?? null, email: u.email ?? null, companyName: u.companyName ?? null, district: u.district ?? null, hasDiploma: !!u.diploma, createdAt: u.createdAt ?? ago(900) })))
    }],
  ]
}
