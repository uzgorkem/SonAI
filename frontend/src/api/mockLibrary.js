// Kayıt, poligon arazi, mahsul ve etken madde kütüphanesinin önizleme taklidi. Kurallar backend ile aynıdır.
import { areaM2, centroid, demoRect, selfIntersects } from '../lib/geo'
import { isValidTc, normalizePhone } from '../constants'

const CROP_DEFAULTS = { Buğday: ['Bezostaja-1', 270], Mısır: ['DM-650', 150], Domates: ['H-2274', 110], Ceviz: ['Chandler', 0], Elma: ['Granny Smith / Starking', 0], Nohut: ['Azkan', 120] }
const addDays = (s, n) => { const x = new Date(s); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) }

/** Eski önizleme verisini yeni yapıya taşır (idempotent). */
export function upgradeDb(db) {
  let changed = false
  db.users.forEach((u) => {
    if (u.firstName) return
    const parts = u.fullName.replace('Zir. Müh.', '').trim().split(/\s+/)
    u.firstName = parts.slice(0, -1).join(' ') || parts[0]; u.lastName = parts.length > 1 ? parts.at(-1) : '-'
    u.phone = normalizePhone(u.phone) ?? u.phone
    if (u.role === 'Engineer') { u.companyName = 'Demo Tarım Danışmanlık'; u.nationalId = '10000000146' }
    changed = true
  })
  db.fields.forEach((f) => { if (!f.boundary) { f.boundary = demoRect(f.latitude, f.longitude, f.areaDecare, f.id); changed = true } })
  if (!db.crops) {
    db.crops = db.fields.map((f) => {
      const [variety, days] = CROP_DEFAULTS[f.crop] ?? [null, 0]
      const y = new Date().getMonth() > 8 ? new Date().getFullYear() + 1 : new Date().getFullYear()
      return { id: 500 + f.id, fieldId: f.id, name: f.crop, variety, plantingDate: f.plantingDate, expectedHarvestDate: days ? addDays(f.plantingDate, days) : `${y}-09-15`, note: null }
    })
    changed = true
  }
  if (!db.ingredients && db.products) {
    let id = 0
    const A = (name, moa, chem) => ({ id: ++id, name, modeOfActionGroup: moa, chemicalGroup: chem, note: null })
    db.ingredients = [A('Deltametrin', 'IRAC 3A', 'Piretroit'), A('Lambda-cyhalothrin', 'IRAC 3A', 'Piretroit'), A('Spinetoram', 'IRAC 5', 'Spinosin'),
      A('Klorantraniliprol', 'IRAC 28', 'Diamid'), A('Tebukonazol', 'FRAC 3', 'Triazol'), A('Azoksistrobin', 'FRAC 11', 'Strobilurin'), A('Difenokonazol', 'FRAC 3', 'Triazol'),
      A('Bakır hidroksit', 'FRAC M01', 'İnorganik bakır'), A('2,4-D amin tuzu', 'HRAC 4 (O)', 'Fenoksi karboksilik asit'), A('Mankozeb', 'FRAC M03', 'Ditiyokarbamat'), A('Abamektin', 'IRAC 6', 'Avermektin')]
    const ing = (n) => db.ingredients.find((x) => x.name === n)
    const map = { 'Deltametrin 25 EC': ['Deltametrin', 25, 'g/L'], 'Lambda-cyhalothrin 5 EC': ['Lambda-cyhalothrin', 50, 'g/L'], 'Spinetoram 25 WG': ['Spinetoram', 250, 'g/kg'],
      'Klorantraniliprol 200 SC': ['Klorantraniliprol', 200, 'g/L'], 'Tebukonazol 250 EW': ['Tebukonazol', 250, 'g/L'], 'Azoksistrobin 250 SC': ['Azoksistrobin', 250, 'g/L'],
      'Bakır hidroksit 50 WP': ['Bakır hidroksit', 50, '%'], '2,4-D amin 500 SL': ['2,4-D amin tuzu', 500, 'g/L'], 'Mankozeb 80 WP': ['Mankozeb', 80, '%'] }
    db.products.forEach((p) => {
      p.ingredients ??= []; p.origin ??= null; p.physicalForm ??= null; p.dosageNotes ??= null
      const m = map[p.name]
      if (p.type === 'Ilac' && m && !p.ingredients.length) { const a = ing(m[0]); p.ingredients = [{ activeIngredientId: a.id, amount: m[1], unit: m[2] }]; p.activeIngredient = a.name; p.modeOfActionGroup = a.modeOfActionGroup }
      if (p.type === 'Gubre' && !p.origin) { p.origin = 'Kimyasal'; p.physicalForm = 'Katı' }
    })
    const notes = { 'Üre %46': 'Üst gübre olarak kardeşlenme ve sapa kalkma döneminde, yağış öncesi uygulayın.', 'DAP 18-46-0': 'Taban gübresi olarak ekimle birlikte verin.', '15-15-15 Kompoze': 'Bahçe ve sebzede dengeli taban gübresi.' }
    db.products.forEach((p) => { if (notes[p.name]) p.dosageNotes = notes[p.name] })
    const base = { category: null, manufacturer: null, isActive: true, nitrogenPercent: null, phosphorusPercent: null, potassiumPercent: null, crop: null, variety: null, origin: null, physicalForm: null, dosageNotes: null }
    db.products.push({ ...base, id: 900, name: 'Azoksistrobin + Difenokonazol 325 SC', type: 'Ilac', category: 'Fungisit', unit: 'ml', manufacturer: 'Demo Kimya',
      activeIngredient: 'Azoksistrobin + Difenokonazol', modeOfActionGroup: 'FRAC 11 + FRAC 3',
      ingredients: [{ activeIngredientId: ing('Azoksistrobin').id, amount: 200, unit: 'g/L' }, { activeIngredientId: ing('Difenokonazol').id, amount: 125, unit: 'g/L' }],
      registrations: [{ id: 901, crop: 'Domates', target: 'Erken yanıklık', minDosePerDecare: 50, maxDosePerDecare: 75, phiDays: 7 }, { id: 902, crop: 'Domates', target: 'Domates mildiyösü', minDosePerDecare: 50, maxDosePerDecare: 75, phiDays: 7 }] })
    db.products.push({ ...base, id: 903, name: 'Sıvı Organik Gübre (Leonardit)', type: 'Gubre', category: 'Organik', origin: 'Organik', physicalForm: 'Sıvı', nitrogenPercent: 2, phosphorusPercent: 0, potassiumPercent: 3, unit: 'L',
      manufacturer: 'Demo Gübre A.Ş.', dosageNotes: 'Damla sulama ile 10-15 gün arayla.', ingredients: [],
      registrations: [{ id: 904, crop: 'Domates', target: null, minDosePerDecare: 1, maxDosePerDecare: 2, phiDays: 0 }, { id: 905, crop: 'Elma', target: null, minDosePerDecare: 2, maxDosePerDecare: 3, phiDays: 0 }] })
    changed = true
  }
  return changed
}

export function libraryRoutes(c) {
  const { ok, fail, me, isEng, canSee, user, nextId, persist, getField, fieldDto } = c
  const db = () => c.db()
  const mask = (id) => (id?.length === 11 ? `${id.slice(0, 3)}******${id.slice(-2)}` : null)
  const userDto = (u, priv = false) => {
    const { password: _p, nationalId, diploma, ...rest } = u // eslint-disable-line no-unused-vars
    return { ...rest, nationalIdMasked: priv ? mask(nationalId) : null, hasDiploma: !!diploma }
  }
  const auth = (u, message = null) => { db().me = u.id; persist(); return ok({ token: `demo-${u.id}`, expiresAt: new Date(Date.now() + 12 * 3600e3).toISOString(), user: userDto(u, true) }, message) }
  const title = (s) => s.trim().split(/\s+/).map((w) => w[0].toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR')).join(' ')
  const NAME = /^[\p{L}][\p{L}\s'.-]{1,59}$/u

  const syncField = (fieldId) => {
    const f = db().fields.find((x) => x.id === fieldId)
    const latest = db().crops.filter((x) => x.fieldId === fieldId).sort((a, b) => b.plantingDate.localeCompare(a.plantingDate) || b.id - a.id)[0]
    if (f && latest) { f.crop = latest.name; f.plantingDate = latest.plantingDate }
  }
  const currentId = (fieldId) => db().crops.filter((x) => x.fieldId === fieldId).sort((a, b) => b.plantingDate.localeCompare(a.plantingDate) || b.id - a.id)[0]?.id
  const cropDto = (cr) => { const f = db().fields.find((x) => x.id === cr.fieldId); return { ...cr, fieldName: f?.name, farmerName: user(f?.userId)?.fullName, isCurrent: currentId(cr.fieldId) === cr.id } }
  const ownField = (id) => { const f = db().fields.find((x) => x.id === +id) || fail('Arazi bulunamadı.'); if (f.userId !== me().id) fail('Bu kayıt üzerinde yetkiniz yok.', 403); return f }
  const validateCrop = (b) => {
    if (!b.name?.trim()) fail('Mahsul adı zorunludur.')
    if (!b.plantingDate) fail('Ekim tarihi zorunludur.')
    if (b.expectedHarvestDate && b.expectedHarvestDate <= b.plantingDate) fail('Tahmini hasat tarihi ekim tarihinden sonra olmalıdır.')
  }
  const applyField = (f, b) => {
    Object.assign(f, { name: b.name.trim(), village: b.village || null, city: b.city || null, district: b.district || null, irrigationType: b.irrigationType, note: b.note || null })
    if (b.boundary?.length >= 3) {
      if (selfIntersects(b.boundary)) fail('Arazi sınırının kenarları kesişiyor.')
      const [lat, lng] = centroid(b.boundary)
      Object.assign(f, { boundary: b.boundary, areaDecare: Math.round(areaM2(b.boundary) / 10) / 100, latitude: lat, longitude: lng })
    } else if (b.boundary) fail('Arazi sınırı en az 3 köşe noktasından oluşmalıdır.')
  }
  const ingDto = (a) => ({ ...a, productCount: db().products.filter((p) => p.ingredients?.some((i) => i.activeIngredientId === a.id)).length })
  const checkIng = (b, id) => {
    if (!isEng()) fail('Bu işlem için yetkiniz yok.', 403)
    if (!b.name?.trim()) fail('Etken madde adı zorunludur.')
    if (db().ingredients.some((a) => a.id !== id && a.name.toLocaleLowerCase('tr-TR') === b.name.trim().toLocaleLowerCase('tr-TR'))) fail('Bu etken madde zaten kayıtlı.')
  }

  return [
    ['POST', /^\/auth\/login$/, (_, b) => {
      const idf = (b.identifier || '').trim(), phone = normalizePhone(idf)
      const u = idf.includes('@') ? db().users.find((x) => x.email === idf.toLowerCase()) : phone && db().users.find((x) => x.phone === phone)
      return u && b.password === (u.password ?? 'Demo123!') ? auth(u) : fail('Telefon/e-posta veya şifre hatalı.')
    }],
    ['POST', /^\/auth\/register$/, (_, b) => {
      const eng = b.role === 'Engineer', phone = normalizePhone(b.phone), email = b.email?.trim().toLowerCase() || null
      if (!NAME.test(b.firstName?.trim() ?? '')) fail('Ad sadece harflerden oluşmalıdır (2-60 karakter).')
      if (!NAME.test(b.lastName?.trim() ?? '')) fail('Soyad sadece harflerden oluşmalıdır (2-60 karakter).')
      if (!phone) fail('Geçerli bir cep telefonu girin (05XX XXX XX XX).')
      if ((b.password ?? '').length < 8 || !/\p{L}/u.test(b.password) || !/\d/.test(b.password)) fail('Şifre en az 8 karakter olmalı, harf ve rakam içermelidir.')
      if (db().users.some((u) => u.phone === phone)) fail('Bu telefon numarası ile kayıtlı bir hesap var.')
      if (email && db().users.some((u) => u.email === email)) fail('Bu e-posta ile kayıtlı bir kullanıcı var.')
      if (eng) {
        if (!b.companyName?.trim()) fail('Firma adı zorunludur.')
        if (!isValidTc(b.nationalId)) fail('T.C. kimlik numarası geçersiz.')
        if (db().users.some((u) => u.nationalId === b.nationalId)) fail('Bu T.C. kimlik numarası ile kayıtlı bir hesap var.')
        const dip = b.diploma
        if (!dip?.name) fail('Mühendislik diploması yüklenmesi zorunludur.')
        if (!['pdf', 'jpg', 'jpeg', 'png'].includes(dip.name.split('.').pop().toLowerCase())) fail('Diploma PDF, JPG veya PNG formatında olmalıdır.')
        if (dip.size > 5 * 1024 * 1024) fail('Diploma dosyası en fazla 5 MB olabilir.')
      }
      const first = title(b.firstName), last = title(b.lastName)
      const u = { id: nextId(), firstName: first, lastName: last, fullName: `${first} ${last}`, email, phone, password: b.password, role: eng ? 'Engineer' : 'Farmer',
        district: b.district || null, village: null, city: 'Ankara', companyName: eng ? b.companyName.trim() : null, nationalId: eng ? b.nationalId : null, diploma: eng ? b.diploma.name : null }
      db().users.push(u)
      return auth(u, 'Hesabınız oluşturuldu.')
    }],
    ['GET', /^\/users\/me$/, () => ok(userDto(me(), true))],
    ['PUT', /^\/fields\/(\d+)$/, ([id], b) => {
      const f = ownField(id); if (!b.name?.trim()) fail('Arazi adı zorunludur.')
      applyField(f, b); persist(); return ok(fieldDto(f), 'Arazi güncellendi.')
    }],
    ['DELETE', /^\/fields\/(\d+)$/, ([id]) => {
      const f = ownField(id)
      const d0 = db()
      d0.fields = d0.fields.filter((x) => x !== f); d0.crops = d0.crops.filter((x) => x.fieldId !== f.id); d0.activities = d0.activities.filter((x) => x.fieldId !== f.id)
      d0.prescriptions = (d0.prescriptions ?? []).filter((x) => x.fieldId !== f.id)
      persist(); return ok(null, 'Arazi silindi.')
    }],
    ['POST', /^\/fields$/, (_, b) => {
      if (isEng()) fail('Bu işlem için yetkiniz yok.', 403)
      if (!b.name?.trim()) fail('Arazi adı zorunludur.'); if (!b.crop) fail('Ekili ürünü seçiniz.')
      const f = { id: nextId(), userId: me().id, crop: b.crop, plantingDate: b.plantingDate || new Date().toISOString().slice(0, 10), areaDecare: b.areaDecare, latitude: b.latitude, longitude: b.longitude }
      applyField(f, b)
      if (!(f.areaDecare > 0)) fail("Alan 0'dan büyük olmalıdır.")
      db().fields.push(f)
      db().crops.push({ id: nextId(), fieldId: f.id, name: f.crop, variety: null, plantingDate: f.plantingDate, expectedHarvestDate: null, note: null })
      persist(); return ok(fieldDto(f), 'Arazi kaydedildi.')
    }],
    ['GET', /^\/crops$/, (_, __, q) => {
      const ids = db().fields.filter((f) => canSee(f.userId)).map((f) => f.id)
      return ok(db().crops.filter((x) => ids.includes(x.fieldId) && (!q.get('fieldId') || x.fieldId === +q.get('fieldId')))
        .sort((a, b) => b.plantingDate.localeCompare(a.plantingDate) || b.id - a.id).map(cropDto))
    }],
    ['POST', /^\/crops$/, (_, b) => {
      if (isEng()) fail('Bu işlem için yetkiniz yok.', 403)
      const f = ownField(b.fieldId); validateCrop(b)
      const cr = { id: nextId(), fieldId: f.id, name: b.name.trim(), variety: b.variety || null, plantingDate: b.plantingDate, expectedHarvestDate: b.expectedHarvestDate || null, note: b.note || null }
      db().crops.push(cr); syncField(f.id); persist(); return ok(cropDto(cr), 'Mahsul eklendi.')
    }],
    ['PUT', /^\/crops\/(\d+)$/, ([id], b) => {
      const cr = db().crops.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404); ownField(cr.fieldId); ownField(b.fieldId); validateCrop(b)
      const old = cr.fieldId
      Object.assign(cr, { fieldId: +b.fieldId, name: b.name.trim(), variety: b.variety || null, plantingDate: b.plantingDate, expectedHarvestDate: b.expectedHarvestDate || null, note: b.note || null })
      syncField(cr.fieldId); if (old !== cr.fieldId) syncField(old); persist(); return ok(cropDto(cr), 'Mahsul güncellendi.')
    }],
    ['DELETE', /^\/crops\/(\d+)$/, ([id]) => {
      const cr = db().crops.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404); ownField(cr.fieldId)
      if (db().crops.filter((x) => x.fieldId === cr.fieldId).length === 1) fail('Arazinin tek mahsul kaydı silinemez; yeni mahsul ekleyin veya bu kaydı düzenleyin.')
      db().crops = db().crops.filter((x) => x !== cr); syncField(cr.fieldId); persist(); return ok(null, 'Mahsul silindi.')
    }],
    ['GET', /^\/activeingredients$/, () => ok([...db().ingredients].sort((a, b) => a.name.localeCompare(b.name, 'tr')).map(ingDto))],
    ['POST', /^\/activeingredients$/, (_, b) => {
      checkIng(b, 0); const a = { id: nextId(), name: b.name.trim(), modeOfActionGroup: b.modeOfActionGroup?.trim().toUpperCase() || null, chemicalGroup: b.chemicalGroup?.trim() || null, note: b.note?.trim() || null }
      db().ingredients.push(a); persist(); return ok(ingDto(a), 'Etken madde eklendi.')
    }],
    ['PUT', /^\/activeingredients\/(\d+)$/, ([id], b) => {
      const a = db().ingredients.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404); checkIng(b, a.id)
      Object.assign(a, { name: b.name.trim(), modeOfActionGroup: b.modeOfActionGroup?.trim().toUpperCase() || null, chemicalGroup: b.chemicalGroup?.trim() || null, note: b.note?.trim() || null })
      c.refreshDerived(); persist(); return ok(ingDto(a), 'Etken madde güncellendi.')
    }],
    ['DELETE', /^\/activeingredients\/(\d+)$/, ([id]) => {
      if (!isEng()) fail('Bu işlem için yetkiniz yok.', 403)
      const used = db().products.filter((p) => p.ingredients?.some((i) => i.activeIngredientId === +id))
      if (used.length) fail(`Bu etken madde ${used.length} ilaçta kullanılıyor (${used.slice(0, 3).map((p) => p.name).join(', ')}). Önce ilaçlardan çıkarın.`)
      db().ingredients = db().ingredients.filter((x) => x.id !== +id); persist(); return ok(null, 'Etken madde silindi.')
    }],
    ['GET', /^\/fields\/(\d+)\/crops$/, ([id]) => { getField(id); return ok(db().crops.filter((x) => x.fieldId === +id).map(cropDto)) }],
  ]
}
