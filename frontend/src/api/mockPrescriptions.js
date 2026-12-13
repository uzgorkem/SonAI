// Reçete modülünün tarayıcı içi taklidi (sadece önizleme). Kurallar backend'deki PrescriptionManager ile aynıdır.
// Ruhsat/doz/PHI değerleri gösterim amaçlıdır, Bakanlık verisi değildir.

export function seedPrescriptions(db, d, h) {
  let pid = 0
  const R = (crop, target, min, max, phi = 0) => ({ id: ++pid, crop, target, minDosePerDecare: min, maxDosePerDecare: max, phiDays: phi })
  const base = { category: null, manufacturer: null, isActive: true, activeIngredient: null, modeOfActionGroup: null, nitrogenPercent: null, phosphorusPercent: null, potassiumPercent: null, crop: null, variety: null }
  let id = 0
  const Ilac = (name, category, ai, moa, unit, manufacturer, ...registrations) => ({ ...base, id: ++id, name, type: 'Ilac', category, activeIngredient: ai, modeOfActionGroup: moa, unit, manufacturer, registrations })
  const Gubre = (name, category, n, p, k, ...registrations) => ({ ...base, id: ++id, name, type: 'Gubre', category, nitrogenPercent: n, phosphorusPercent: p, potassiumPercent: k, unit: 'kg', manufacturer: 'Demo Gübre A.Ş.', registrations })
  const Tohum = (name, crop, variety, category, unit, min, max) => ({ ...base, id: ++id, name, type: 'Tohum', crop, variety, category, unit, manufacturer: 'Demo Tohumculuk', registrations: [R(crop, null, min, max)] })
  db.products = [
    Ilac('Deltametrin 25 EC', 'İnsektisit', 'Deltametrin', 'IRAC 3A', 'ml', 'Demo Agro', R('Buğday', 'Süne', 30, 50, 14), R('Elma', 'Elma içkurdu', 40, 60, 7), R('Mısır', 'Mısır koçan kurdu', 30, 50, 21)),
    Ilac('Lambda-cyhalothrin 5 EC', 'İnsektisit', 'Lambda-cyhalothrin', 'IRAC 3A', 'ml', 'Demo Agro', R('Buğday', 'Süne', 15, 25, 14), R('Ceviz', 'Ceviz içkurdu', 40, 60, 14)),
    Ilac('Spinetoram 25 WG', 'İnsektisit', 'Spinetoram', 'IRAC 5', 'g', 'Demo Kimya', R('Domates', 'Domates güvesi (Tuta absoluta)', 10, 15, 3), R('Elma', 'Elma içkurdu', 20, 30, 7)),
    Ilac('Klorantraniliprol 200 SC', 'İnsektisit', 'Klorantraniliprol', 'IRAC 28', 'ml', 'Demo Kimya', R('Domates', 'Domates güvesi (Tuta absoluta)', 15, 20, 1), R('Elma', 'Elma içkurdu', 15, 25, 14), R('Mısır', 'Mısır koçan kurdu', 10, 15, 14)),
    Ilac('Tebukonazol 250 EW', 'Fungisit', 'Tebukonazol', 'FRAC 3', 'ml', 'Demo Agro', R('Buğday', 'Sarı pas', 50, 75, 35), R('Elma', 'Karaleke', 30, 40, 14)),
    Ilac('Azoksistrobin 250 SC', 'Fungisit', 'Azoksistrobin', 'FRAC 11', 'ml', 'Demo Kimya', R('Domates', 'Domates mildiyösü', 60, 80, 7), R('Domates', 'Erken yanıklık', 60, 80, 7), R('Nohut', 'Nohut antraknozu', 80, 100, 21), R('Buğday', 'Sarı pas', 80, 100, 35)),
    Ilac('Bakır hidroksit 50 WP', 'Fungisit / Bakterisit', 'Bakır hidroksit', 'FRAC M01', 'g', 'Demo Agro', R('Domates', 'Domates mildiyösü', 150, 250, 7), R('Ceviz', 'Ceviz yaprak lekesi (Antraknoz)', 200, 300, 21), R('Elma', 'Ateş yanıklığı', 150, 200, 21)),
    Ilac('2,4-D amin 500 SL', 'Herbisit', '2,4-D amin tuzu', 'HRAC 4 (O)', 'ml', 'Demo Kimya', R('Buğday', 'Geniş yapraklı yabancı otlar', 100, 150, 0)),
    Ilac('Mankozeb 80 WP', 'Fungisit', 'Mankozeb', 'FRAC M03', 'g', 'Demo Agro', R('Elma', 'Karaleke', 150, 200, 28), R('Domates', 'Erken yanıklık', 200, 250, 7)),
    Gubre('Üre %46', 'Azotlu', 46, 0, 0, R('Buğday', null, 15, 25), R('Mısır', null, 20, 35)),
    Gubre('DAP 18-46-0', 'Fosforlu', 18, 46, 0, R('Buğday', null, 15, 20), R('Nohut', null, 10, 15), R('Mısır', null, 20, 25)),
    Gubre('20-20-0 Kompoze', 'Kompoze', 20, 20, 0, R('Buğday', null, 20, 30)),
    Gubre('15-15-15 Kompoze', 'Kompoze', 15, 15, 15, R('Domates', null, 30, 50), R('Elma', null, 40, 60), R('Ceviz', null, 40, 60)),
    Gubre('Amonyum Sülfat %21', 'Azotlu', 21, 0, 0, R('Buğday', null, 20, 30), R('Elma', null, 30, 50)),
    Gubre('CAN %26', 'Azotlu', 26, 0, 0, R('Buğday', null, 15, 25), R('Mısır', null, 20, 30)),
    Tohum('Bezostaja-1 (Sertifikalı)', 'Buğday', 'Bezostaja-1', 'Sertifikalı', 'kg', 18, 22),
    Tohum('Esperia (Sertifikalı)', 'Buğday', 'Esperia', 'Sertifikalı', 'kg', 18, 24),
    Tohum('Mısır Hibrit DM-650', 'Mısır', 'DM-650', 'Hibrit', 'kg', 2, 3),
    Tohum('Nohut Azkan', 'Nohut', 'Azkan', 'Sertifikalı', 'kg', 10, 14),
    Tohum('Domates Fidesi H-2274', 'Domates', 'H-2274', 'Hibrit fide', 'adet', 2500, 3000),
  ]
  const P = Object.fromEntries(db.products.map((p) => [p.name.split(' ')[0], p.id]))
  // kısa adlar: Deltametrin=1, Lambda-cyhalothrin=2, Spinetoram=3, Klorantraniliprol=4, Tebukonazol=5, Azoksistrobin=6, Bakır=7, 2,4-D=8, Mankozeb=9, Üre=10, DAP=11, 20-20-0=12, 15-15-15=13
  let sid = 0
  const S = (userId, productId, batchNo, quantity, exp) => ({ id: ++sid, userId, productId, batchNo, quantity, expiryDate: d(exp) })
  db.stocks = [
    S(2, 8, '24D-2401', 4000, 400), S(2, 1, 'DLT-2405', 1500, 300), S(2, 5, 'TBK-2410', 7000, 500), S(2, 2, 'LCY-2311', 2500, 200), S(2, 10, 'URE-25', 2000, 700), S(2, 1, 'DLT-2201', 400, -40),
    S(3, 10, 'URE-25B', 1800, 700), S(3, 5, 'TBK-2402', 3000, 25),
    S(4, 6, 'AZK-2406', 600, 365), S(4, 6, 'AZK-2203', 500, -90), S(4, 7, 'BKR-2205', 1500, -15), S(4, 13, 'NPK-25', 300, 900),
    S(5, 9, 'MNK-2404', 1000, 250), S(5, 13, 'NPK-25C', 500, 900),
    S(6, 6, 'AZK-2408', 2000, 400), S(6, 11, 'DAP-25', 500, 800),
  ]
  void P
  let tid = 0
  const T = (name, crop, target, validDays, note, ...items) => ({ id: ++tid, name, crop, target, validDays, note, items: items.map(([productId, dosePerDecare]) => ({ productId, dosePerDecare })) })
  db.templates = [
    T('Buğday sarı pas – triazol', 'Buğday', 'Sarı pas', 10, 'Bayrak yaprak döneminde, ilk püstüller görülünce.', [5, 60]),
    T('Buğday süne – ergin dönemi', 'Buğday', 'Süne', 7, 'Ekonomik zarar eşiği aşıldığında. Rotasyon için piretroit dışı seçenekleri değerlendirin.', [1, 40]),
    T('Domates mildiyö – koruyucu', 'Domates', 'Domates mildiyösü', 14, 'Nemli dönemde 7-10 gün arayla.', [7, 200]),
    T('Buğday üst gübre (kardeşlenme)', 'Buğday', null, 21, 'Yağış öncesi, kardeşlenme döneminde.', [10, 20]),
  ]
  let rid = 0, aid = 0
  const at = (daysAgo) => { const x = new Date(); x.setDate(x.getDate() - daysAgo); x.setHours(9, 0, 0, 0); return x.toISOString() }
  const I = (productId, dose, area, applied = 0) => ({ id: ++aid, productId, dosePerDecare: dose, totalQuantity: dose * area, appliedQuantity: applied })
  const Pr = (fieldId, target, area, status, from, valid, note, ...items) => {
    const f = db.fields.find((x) => x.id === fieldId)
    return { id: ++rid, fieldId, crop: f.crop, target, areaDecare: area, appliedAreaDecare: 0, status, validFrom: d(from), validUntil: d(from + valid), note, createdById: 1,
      approvedById: status === 'Taslak' ? null : 1, approvedAt: status === 'Taslak' ? null : at(-from), createdAt: at(1 - from), items, applications: [] }
  }
  const A = (by, daysAgo, area, lat, lon, dist, wind, temp, rain, risk, flags, note, ...items) => ({
    id: ++aid, appliedById: by, appliedAt: at(daysAgo), areaDecare: area, latitude: lat, longitude: lon, distanceToFieldM: dist, gpsInsideField: true, photoUrl: null,
    windKmh: wind, tempC: temp, rainMm: rain, weatherRisk: risk, note, flags,
    items: items.map(([productId, quantity, presc]) => { const dose = Math.round((quantity / area) * 1000) / 1000; return { productId, quantity, dosePerDecare: dose, prescribedDosePerDecare: presc, deviationPercent: Math.round(((dose - presc) / presc) * 1000) / 10 } }),
  })
  const p1 = Pr(1, 'Geniş yapraklı yabancı otlar', 85, 'Tamamlandi', -50, 10, 'Kardeşlenme sonu, sapa kalkmadan önce.', I(8, 120, 85, 10200))
  p1.appliedAreaDecare = 85; p1.applications.push(A(2, 46, 85, 39.6265, 32.059, 85, 8, 14, 0, false, [], 'Sabah erken uygulandı.', [8, 10200, 120]))
  const p2 = Pr(1, 'Süne', 85, 'Tamamlandi', -22, 7, 'Ergin süne yoğunluğu eşiğin üstünde.', I(1, 40, 85, 3910))
  p2.appliedAreaDecare = 85; p2.applications.push(A(2, 20, 85, 39.6259, 32.0575, 60, 11, 22, 0, false, [{ level: 'Uyari', code: 'DOZ_SAPMA', message: 'Deltametrin 25 EC: uygulanan doz reçeteden %+15 farklı.' }], null, [1, 3910, 40]))
  const p3 = Pr(1, 'Sarı pas', 85, 'Onaylandi', -1, 10, 'Bayrak yaprakta ilk püstüller görüldü.', I(5, 60, 85))
  const p4 = Pr(4, 'Domates mildiyösü', 6, 'KismenUygulandi', -3, 10, 'Sera havalandırmasını artırın.', I(6, 70, 6, 290))
  p4.appliedAreaDecare = 4; p4.applications.push(A(4, 2, 4, 40.1694, 31.9205, 40, 18, 27, 0, true, [
    { level: 'Uyari', code: 'HAVA_RISK', message: 'Uygulama riskli hava koşulunda yapıldı: rüzgar 18 km/sa.' },
    { level: 'Bilgi', code: 'FOTO_YOK', message: 'Uygulama fotoğrafı eklenmedi.' }], '1. tünel tamamlandı.', [6, 290, 70]))
  const p5 = Pr(3, null, 120, 'Onaylandi', -2, 21, 'Yağış öncesine denk getirin.', I(10, 15, 120))
  const p6 = Pr(6, 'Karaleke', 18, 'Taslak', 0, 10, 'Çiçek öncesi koruyucu.', I(9, 180, 18))
  const p7 = Pr(7, 'Nohut antraknozu', 40, 'Onaylandi', -25, 10, 'Yağış sonrası koruyucu.', I(6, 90, 40))
  db.prescriptions = [p1, p2, p3, p4, p5, p6, p7]
  db.audit = db.prescriptions.map((p, i) => ({ id: i + 1, entityName: 'Prescription', entityId: p.id, action: 'Oluşturuldu', userName: 'Sistem', createdAt: p.createdAt, changes: JSON.stringify({ Status: p.status, FieldId: String(p.fieldId) }) }))
  void h
}

import { contains, distanceToRingM } from '../lib/geo'

export function prescriptionRoutes(c) {
  const { ok, fail, me, isEng, canSee, user, nextId, persist, d, weather } = c
  const db = () => c.db()
  const today = () => d(0)
  const same = (a, b) => (a ?? '').trim().toLocaleLowerCase('tr-TR') === (b ?? '').trim().toLocaleLowerCase('tr-TR')
  const product = (id) => db().products.find((p) => p.id === +id)
  const field = (id) => db().fields.find((f) => f.id === +id)
  const fmt = (n) => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 })
  const audit = (entityName, entityId, action, changes = {}) => {
    db().audit.push({ id: nextId(), entityName, entityId, action, userName: me().fullName, createdAt: new Date().toISOString(), changes: JSON.stringify(changes) })
  }
  const findReg = (p, crop, target) => p.registrations.find((r) => same(r.crop, crop) && (p.type !== 'Ilac' || same(r.target, target)))
    ?? (p.type === 'Ilac' ? null : p.registrations.find((r) => same(r.crop, crop)))

  const ingredient = (id) => db().ingredients?.find((a) => a.id === id)
  const productDto = (p) => ({ ...p, usageCount: db().prescriptions.filter((x) => x.items.some((i) => i.productId === p.id)).length,
    ingredients: (p.ingredients ?? []).map((i) => ({ ...i, name: ingredient(i.activeIngredientId)?.name ?? '?', modeOfActionGroup: ingredient(i.activeIngredientId)?.modeOfActionGroup ?? null })).sort((a, b) => b.amount - a.amount) })
  const derive = (p) => {
    if (p.type !== 'Ilac' || !p.ingredients?.length) return
    const ord = [...p.ingredients].sort((a, b) => b.amount - a.amount).map((i) => ingredient(i.activeIngredientId)).filter(Boolean)
    p.activeIngredient = ord.map((a) => a.name).join(' + ')
    const g = [...new Set(ord.map((a) => a.modeOfActionGroup).filter(Boolean))]
    p.modeOfActionGroup = g.length ? g.join(' + ') : null
  }
  const groupSet = (g) => new Set((g ?? '').split('+').map((x) => x.trim()).filter(Boolean))
  const stockDto = (s) => {
    const p = product(s.productId)
    return { ...s, ownerName: user(s.userId)?.fullName, productName: p.name, productType: p.type, unit: p.unit, isExpired: s.expiryDate < today(), expiresSoon: s.expiryDate >= today() && s.expiryDate <= d(30) }
  }
  const templateDto = (t) => ({ ...t, items: t.items.map((i) => ({ ...i, productName: product(i.productId)?.name, unit: product(i.productId)?.unit })) })

  const safeHarvest = (p) => {
    let max = null
    p.applications.forEach((a) => a.items.forEach((i) => {
      const pr = product(i.productId), reg = pr && findReg(pr, p.crop, p.target)
      if (!reg || reg.phiDays <= 0) return
      const x = new Date(a.appliedAt); x.setDate(x.getDate() + reg.phiDays); const s = x.toISOString().slice(0, 10)
      if (!max || s > max) max = s
    }))
    return max
  }
  const appDto = (p, a) => ({ ...a, prescriptionId: p.id, appliedByName: user(a.appliedById)?.fullName,
    items: a.items.map((i) => ({ ...i, productName: product(i.productId)?.name, unit: product(i.productId)?.unit })) })
  const dto = (p, issues = []) => {
    const f = field(p.fieldId)
    return {
      ...p, fieldName: f.name, farmerName: user(f.userId).fullName, farmerId: f.userId, remainingAreaDecare: Math.max(0, p.areaDecare - p.appliedAreaDecare),
      createdByName: user(p.createdById)?.fullName, approvedByName: user(p.approvedById)?.fullName ?? null, safeHarvestDate: safeHarvest(p),
      items: p.items.map((i) => { const pr = product(i.productId); return { ...i, productName: pr.name, productType: pr.type, activeIngredient: pr.activeIngredient, modeOfActionGroup: pr.modeOfActionGroup, unit: pr.unit, remainingQuantity: Math.max(0, i.totalQuantity - i.appliedQuantity), phiDays: findReg(pr, p.crop, p.target)?.phiDays ?? null } }),
      applications: [...p.applications].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)).map((a) => appDto(p, a)), issues,
    }
  }
  const expire = () => db().prescriptions.forEach((p) => { if (['Onaylandi', 'KismenUygulandi'].includes(p.status) && p.validUntil < today()) p.status = 'SuresiDoldu' })
  const visible = () => { expire(); return db().prescriptions.filter((p) => isEng() ? canSee(field(p.fieldId).userId) : (field(p.fieldId).userId === me().id && p.status !== 'Taslak')) }
  const get = (id) => visible().find((p) => p.id === +id) || fail('Kayıt bulunamadı.', 404)
  const engOnly = () => { if (!isEng()) fail('Bu işlem için yetkiniz yok.', 403) }

  function validate(f, target, area, items) {
    const out = [], add = (level, code, message) => out.push({ level, code, message })
    if (!(area > 0)) add('Hata', 'ALAN', "Uygulama alanı 0'dan büyük olmalıdır.")
    else if (area > f.areaDecare) add('Hata', 'ALAN', `Uygulama alanı (${fmt(area)} da) parsel alanını (${fmt(f.areaDecare)} da) aşıyor.`)
    if (!items.length) add('Hata', 'URUN_YOK', 'Reçetede en az bir ürün olmalıdır.')
    if (new Set(items.map((i) => i.productId)).size !== items.length) add('Hata', 'TEKRAR', 'Aynı ürün reçetede birden fazla kez yer alıyor.')
    const stocks = db().stocks.filter((s) => s.userId === f.userId)
    for (const it of items) {
      const p = product(it.productId)
      if (!p) { add('Hata', 'URUN', 'Ürün katalogda bulunamadı.'); continue }
      if (!p.isActive) add('Hata', 'PASIF', `${p.name} katalogda pasif durumda.`)
      if (!(it.dosePerDecare > 0)) { add('Hata', 'DOZ', `${p.name}: doz 0'dan büyük olmalıdır.`); continue }
      if (p.type === 'Ilac' && !target?.trim()) add('Hata', 'HEDEF', `${p.name} bir bitki koruma ürünü; reçetede hedef zararlı/hastalık/ot belirtilmelidir.`)
      if (p.type === 'Tohum' && !same(p.crop, f.crop)) add('Hata', 'TOHUM_BITKI', `${p.name} tohumu ${p.crop} içindir, parseldeki ürün ${f.crop}.`)
      const reg = findReg(p, f.crop, target)
      if (!reg) {
        if (p.type === 'Ilac') {
          const forCrop = p.registrations.some((r) => same(r.crop, f.crop))
          add('Hata', forCrop ? 'RUHSAT_HEDEF' : 'RUHSAT_YOK', forCrop ? `${p.name}, ${f.crop} için ruhsatlı ama "${target}" hedefi için ruhsatı yok.` : `${p.name}, ${f.crop} bitkisinde ruhsatlı değil.`)
        } else if (p.type === 'Gubre' && p.registrations.length) add('Uyari', 'ONERI_DISI', `${p.name} için ${f.crop} önerilen bitkiler arasında değil.`)
      } else {
        if (it.dosePerDecare > reg.maxDosePerDecare) add('Hata', 'DOZ_FAZLA', `${p.name}: ${fmt(it.dosePerDecare)} ${p.unit}/da, izinli üst sınırı (${fmt(reg.maxDosePerDecare)}) aşıyor.`)
        else if (it.dosePerDecare < reg.minDosePerDecare) add('Uyari', 'DOZ_AZ', `${p.name}: ${fmt(it.dosePerDecare)} ${p.unit}/da, önerilen alt sınırın (${fmt(reg.minDosePerDecare)}) altında. Etkinlik düşebilir, direnç riski artar.`)
        if (reg.phiDays > 0) add('Bilgi', 'PHI', `${p.name}: hasat öncesi bekleme süresi ${reg.phiDays} gün.`)
      }
      if (area > 0) {
        const need = it.dosePerDecare * area
        const valid = stocks.filter((s) => s.productId === p.id && s.expiryDate >= today()).reduce((a, s) => a + s.quantity, 0)
        const expired = stocks.filter((s) => s.productId === p.id && s.expiryDate < today()).reduce((a, s) => a + s.quantity, 0)
        if (valid < need) {
          const skt = expired > 0 && valid === 0
          add('Uyari', skt ? 'SKT' : 'STOK_YETERSIZ', skt ? `${p.name}: çiftçinin deposundaki ${fmt(expired)} ${p.unit} ürünün son kullanma tarihi geçmiş.` : `${p.name}: gereken ${fmt(need)} ${p.unit}, çiftçi deposunda geçerli ${fmt(valid)} ${p.unit} var.`)
        }
      }
    }
    const groups = items.map((i) => product(i.productId)).filter((p) => p?.type === 'Ilac' && p.modeOfActionGroup)
    if (groups.length) {
      const since = new Date(Date.now() - 120 * 864e5).toISOString()
      const last = db().prescriptions.filter((p) => p.fieldId === f.id).flatMap((p) => p.applications).filter((a) => a.appliedAt >= since)
        .flatMap((a) => a.items.map((i) => ({ appliedAt: a.appliedAt, p: product(i.productId) }))).filter((x) => x.p?.type === 'Ilac' && x.p.modeOfActionGroup)
      if (last.length) {
        const lastDate = last.map((x) => x.appliedAt).sort().at(-1)
        for (const g of groups)
          for (const hit of last.filter((x) => x.appliedAt === lastDate)) {
            const common = [...groupSet(g.modeOfActionGroup)].filter((x) => groupSet(hit.p.modeOfActionGroup).has(x))
            if (common.length) add('Uyari', 'ROTASYON', `${g.name} ile son uygulamadaki ${hit.p.name} aynı etki grubunda (${common.join(', ')}; ${new Date(hit.appliedAt).toLocaleDateString('tr-TR')}). Direnç riski: farklı gruba geçin.`)
          }
      }
    }
    return out
  }
  const check = (b) => {
    engOnly()
    const f = field(b.fieldId); if (!f || !canSee(f.userId)) fail('Parsel bulunamadı veya çiftçiyle onaylı bağlantınız yok.')
    const issues = validate(f, b.target, +b.areaDecare, b.items || [])
    if (b.validUntil < b.validFrom) issues.push({ level: 'Hata', code: 'TARIH', message: 'Geçerlilik bitişi başlangıçtan önce olamaz.' })
    return { issues, canApprove: issues.every((i) => i.level !== 'Hata') }
  }
  const phi = (fieldId) => {
    const list = db().prescriptions.filter((p) => p.fieldId === +fieldId && p.applications.length)
    let safe = null, reason = null
    list.forEach((p) => { const s = safeHarvest(p); if (s && (!safe || s > safe)) { safe = s; reason = `Reçete #${p.id}: ${p.items.map((i) => product(i.productId)).filter((x) => x.type === 'Ilac').map((x) => x.name).join(', ')}` } })
    const days = safe ? Math.max(0, Math.round((new Date(safe) - new Date(today())) / 864e5)) : 0
    return { fieldId: +fieldId, safeHarvestDate: safe, daysLeft: days, reason: days > 0 ? reason : null }
  }
  const productValidate = (b) => {
    if (!b.name?.trim()) fail('Ürün adı zorunludur.')
    if (!b.unit?.trim()) fail('Birim zorunludur.')
    if (db().products.some((p) => p.id !== b.id && p.type === b.type && p.name.toLocaleLowerCase('tr-TR') === b.name.trim().toLocaleLowerCase('tr-TR'))) fail('Bu adla kayıtlı bir ürün zaten var.')
    if (b.type === 'Ilac') {
      const ing = b.ingredients ?? []
      if (!ing.length) fail('İlaç için en az bir etken madde ekleyin.')
      if (new Set(ing.map((i) => i.activeIngredientId)).size !== ing.length) fail('Aynı etken madde iki kez eklenemez.')
      if (ing.some((i) => !(i.amount > 0))) fail("Etken madde oranı 0'dan büyük olmalıdır.")
      if (ing.some((i) => i.unit === '%' && i.amount > 100)) fail("Yüzde oranı 100'ü geçemez.")
      if (ing.some((i) => !ingredient(i.activeIngredientId))) fail('Etken madde kütüphanede bulunamadı.')
    }
    if (b.type === 'Gubre' && !['Organik', 'Kimyasal', 'Organomineral'].includes(b.origin)) fail('Gübre tipi (Organik, Kimyasal, Organomineral) seçiniz.')
    if (b.type === 'Gubre' && !['Katı', 'Sıvı'].includes(b.physicalForm)) fail('Gübre formu (Katı, Sıvı) seçiniz.')
    if (b.type === 'Gubre' && (+b.nitrogenPercent || 0) + (+b.phosphorusPercent || 0) + (+b.potassiumPercent || 0) > 100) fail('N + P + K toplamı %100\'ü geçemez.')
    if (b.type === 'Tohum' && !b.crop?.trim()) fail('Tohum için bitki zorunludur.')
    for (const r of b.registrations || []) {
      if (!r.crop?.trim()) fail('Her kullanım satırında bitki seçilmelidir.')
      if (b.type === 'Ilac' && !r.target?.trim()) fail('İlaç ruhsatında hedef zorunludur.')
      if (!(r.minDosePerDecare >= 0) || !(r.maxDosePerDecare > 0) || r.minDosePerDecare > r.maxDosePerDecare) fail('Doz aralığı geçersiz.')
    }
  }
  const applyProduct = (p, b) => { Object.assign(p, {
    name: b.name.trim(), type: b.type, category: b.category || null, manufacturer: b.manufacturer || null, unit: b.unit, isActive: b.isActive ?? true,
    activeIngredient: null, modeOfActionGroup: null, ingredients: b.type === 'Ilac' ? b.ingredients.map((i) => ({ activeIngredientId: +i.activeIngredientId, amount: +i.amount, unit: i.unit })) : [],
    origin: b.type === 'Gubre' ? b.origin : null, physicalForm: b.type === 'Gubre' ? b.physicalForm : null, dosageNotes: b.dosageNotes?.trim() || null,
    nitrogenPercent: b.type === 'Gubre' ? +b.nitrogenPercent || 0 : null, phosphorusPercent: b.type === 'Gubre' ? +b.phosphorusPercent || 0 : null, potassiumPercent: b.type === 'Gubre' ? +b.potassiumPercent || 0 : null,
    crop: b.type === 'Tohum' ? b.crop : null, variety: b.type === 'Tohum' ? b.variety || null : null,
    registrations: (b.registrations || []).map((r) => ({ id: nextId(), crop: r.crop, target: b.type === 'Ilac' ? r.target : r.target || null, minDosePerDecare: +r.minDosePerDecare, maxDosePerDecare: +r.maxDosePerDecare, phiDays: b.type === 'Ilac' ? +r.phiDays || 0 : 0 })),
  }); derive(p); return p }

  function addApplication(id, b) {
    const p = get(id), f = field(p.fieldId)
    if (p.status === 'SuresiDoldu') fail('Reçetenin geçerlilik süresi dolmuş. Mühendisten yeni reçete isteyin.')
    if (!['Onaylandi', 'KismenUygulandi'].includes(p.status)) fail('Sadece onaylı reçeteye uygulama girilebilir.')
    const area = +b.areaDecare, remaining = p.areaDecare - p.appliedAreaDecare
    if (!(area > 0)) fail("Uygulanan alan 0'dan büyük olmalıdır.")
    if (area > remaining + 0.001) fail(`Uygulanan alan kalan alanı (${fmt(remaining)} da) aşıyor.`)
    if (!b.items?.length) fail('Kullanılan ürün miktarlarını girin.')
    const appliedAt = b.appliedAt || new Date().toISOString()
    const flags = [], flag = (level, code, message) => flags.push({ level, code, message })
    const items = b.items.map((inp) => {
      const it = p.items.find((x) => x.productId === inp.productId) || fail('Reçetede olmayan ürün bildirilemez.')
      const pr = product(it.productId), dose = Math.round((inp.quantity / area) * 1000) / 1000
      const dev = Math.round(((dose - it.dosePerDecare) / it.dosePerDecare) * 1000) / 10
      const sign = `${dev > 0 ? '+' : ''}${fmt(dev)}`
      if (Math.abs(dev) > 25) flag('Hata', 'DOZ_SAPMA', `${pr.name}: uygulanan ${fmt(dose)} ${pr.unit}/da, reçete ${fmt(it.dosePerDecare)} (%${sign}).`)
      else if (Math.abs(dev) > 10) flag('Uyari', 'DOZ_SAPMA', `${pr.name}: uygulanan doz reçeteden %${sign} farklı.`)
      const reg = findReg(pr, p.crop, p.target)
      if (reg && dose > reg.maxDosePerDecare) flag('Hata', 'RUHSAT_DOZ', `${pr.name}: uygulanan doz ruhsatlı üst sınırı (${fmt(reg.maxDosePerDecare)}) aşıyor.`)
      return { productId: it.productId, quantity: +inp.quantity, dosePerDecare: dose, prescribedDosePerDecare: it.dosePerDecare, deviationPercent: dev }
    })
    p.items.filter((x) => !items.some((i) => i.productId === x.productId)).forEach((x) => flag('Uyari', 'URUN_EKSIK', `${product(x.productId).name} bu uygulamada bildirilmedi.`))
    let distance = null, inside = null
    if (b.latitude != null && b.longitude != null && f.boundary?.length >= 3) {
      const within = contains(f.boundary, b.latitude, b.longitude)
      distance = within ? 0 : Math.round(distanceToRingM(f.boundary, b.latitude, b.longitude))
      inside = within || distance <= 75
      if (!inside) flag('Uyari', 'GPS_DISI', `Konum parsel sınırının yaklaşık ${distance} m dışında.`)
    } else if (b.latitude != null && b.longitude != null) {
      const R = 6371000, rad = Math.PI / 180, dLat = (f.latitude - b.latitude) * rad, dLon = (f.longitude - b.longitude) * rad
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(b.latitude * rad) * Math.cos(f.latitude * rad) * Math.sin(dLon / 2) ** 2
      distance = Math.round(2 * R * Math.asin(Math.sqrt(a)))
      const radius = Math.sqrt((f.areaDecare * 1000) / Math.PI) + 75
      inside = distance <= radius
      if (!inside) flag('Uyari', 'GPS_DISI', `Konum parselden yaklaşık ${distance} m uzakta (izin verilen ~${Math.round(radius)} m).`)
    } else flag('Uyari', 'GPS_YOK', 'Uygulama konumu alınmadı.')
    if (!b.photoUrl) flag('Bilgi', 'FOTO_YOK', 'Uygulama fotoğrafı eklenmedi.')
    let { windKmh: wind, tempC: temp, rainMm: rain } = b
    if (wind == null || temp == null || rain == null) {
      const hr = weather(f.latitude, f.longitude).nextHours[0]
      wind ??= hr.wind; temp ??= hr.temp; rain ??= hr.precipitation
    }
    const risks = []
    if (wind >= 15) risks.push(`rüzgar ${fmt(wind)} km/sa`)
    if (rain > 0.1) risks.push(`yağış ${fmt(rain)} mm`)
    if (temp < 5 || temp > 28) risks.push(`sıcaklık ${fmt(temp)} °C`)
    const risk = p.items.some((i) => product(i.productId).type === 'Ilac') && risks.length > 0
    if (risk) flag('Uyari', 'HAVA_RISK', `Uygulama riskli hava koşulunda yapıldı: ${risks.join(', ')}.`)
    const appDate = appliedAt.slice(0, 10)
    items.forEach((ai) => {
      let left = ai.quantity
      db().stocks.filter((s) => s.userId === f.userId && s.productId === ai.productId && s.expiryDate >= appDate && s.quantity > 0).sort((a, b2) => a.expiryDate.localeCompare(b2.expiryDate))
        .forEach((s) => { if (left <= 0) return; const t = Math.min(left, s.quantity); s.quantity -= t; left -= t })
      const name = product(ai.productId).name
      if (left > 0) {
        const expired = db().stocks.some((s) => s.userId === f.userId && s.productId === ai.productId && s.expiryDate < appDate && s.quantity > 0)
        flag(expired ? 'Hata' : 'Uyari', expired ? 'SKT' : 'STOK_DISI', expired ? `${name}: geçerli stok yetmedi, depoda yalnızca son kullanma tarihi geçmiş parti var. Süresi geçmiş ürün kullanılmış olabilir.` : `${name}: ${fmt(left)} birim depo kaydı dışında kullanıldı.`)
      }
      p.items.find((x) => x.productId === ai.productId).appliedQuantity += ai.quantity
    })
    const app = { id: nextId(), appliedById: me().id, appliedAt, areaDecare: area, latitude: b.latitude ?? null, longitude: b.longitude ?? null, distanceToFieldM: distance, gpsInsideField: inside,
      photoUrl: b.photoUrl || null, windKmh: wind, tempC: temp, rainMm: rain, weatherRisk: risk, note: b.note || null, flags, items }
    p.applications.push(app)
    const old = p.status
    p.appliedAreaDecare += area
    p.status = p.appliedAreaDecare >= p.areaDecare - 0.001 ? 'Tamamlandi' : 'KismenUygulandi'
    const types = p.items.map((i) => product(i.productId).type)
    db().activities.push({ id: nextId(), fieldId: f.id, type: types.includes('Ilac') ? 'Ilaclama' : types.every((t) => t === 'Tohum') ? 'Ekim' : 'Gubreleme', date: appDate,
      product: p.items.map((i) => product(i.productId).name).join(', '), dose: items.map((a) => `${fmt(a.dosePerDecare)} ${product(a.productId).unit}/da`).join(', '),
      note: `Reçete #${p.id} kapsamında ${fmt(area)} da uygulama.${b.note ? ' ' + b.note : ''}`, photoUrl: b.photoUrl || null })
    audit('PrescriptionApplication', app.id, 'Oluşturuldu', { PrescriptionId: String(p.id), AreaDecare: String(area), WeatherRisk: String(risk) })
    audit('Prescription', p.id, 'Güncellendi', { Status: { eski: old, yeni: p.status }, AppliedAreaDecare: { eski: String(p.appliedAreaDecare - area), yeni: String(p.appliedAreaDecare) } })
    persist()
    const msg = flags.some((x) => x.level === 'Hata') ? 'Uygulama kaydedildi; kritik uyarılar var.' : flags.some((x) => x.level === 'Uyari') ? 'Uygulama kaydedildi; uyarılar var.' : 'Uygulama kaydedildi.'
    return ok({ application: appDto(p, app), prescription: dto(p) }, msg)
  }

  return [
    ['GET', /^\/products$/, (_, __, q) => ok(db().products.filter((p) => (!q.get('type') || p.type === q.get('type')) && (q.get('includeInactive') === 'true' || p.isActive)).map(productDto).sort((a, b) => a.name.localeCompare(b.name, 'tr')))],
    ['GET', /^\/products\/(\d+)$/, ([id]) => ok(productDto(product(id) || fail('Kayıt bulunamadı.', 404)))],
    ['POST', /^\/products$/, (_, b) => { engOnly(); productValidate(b); const p = applyProduct({ id: nextId() }, b); db().products.push(p); audit('Product', p.id, 'Oluşturuldu', { Name: p.name, Type: p.type }); persist(); return ok(productDto(p), 'Ürün kataloğa eklendi.') }],
    ['PUT', /^\/products\/(\d+)$/, ([id], b) => { engOnly(); productValidate({ ...b, id: +id }); const p = product(id) || fail('Kayıt bulunamadı.', 404); const old = p.name; applyProduct(p, b); audit('Product', p.id, 'Güncellendi', old !== p.name ? { Name: { eski: old, yeni: p.name } } : { Kayıt: 'düzenlendi' }); persist(); return ok(productDto(p), 'Ürün güncellendi.') }],
    ['DELETE', /^\/products\/(\d+)$/, ([id]) => {
      engOnly(); const p = product(id) || fail('Kayıt bulunamadı.', 404)
      const used = db().prescriptions.some((x) => x.items.some((i) => i.productId === p.id)) || db().stocks.some((s) => s.productId === p.id)
      if (used) { p.isActive = false; audit('Product', p.id, 'Güncellendi', { IsActive: { eski: 'True', yeni: 'False' } }); persist(); return ok(null, 'Ürün reçete/stok kayıtlarında kullanıldığı için silinmedi, pasife alındı.') }
      db().products = db().products.filter((x) => x.id !== p.id); audit('Product', p.id, 'Silindi'); persist(); return ok(null, 'Ürün katalogdan çıkarıldı.')
    }],
    ['GET', /^\/stocks$/, (_, __, q) => ok(db().stocks.filter((s) => canSee(s.userId) && (!q.get('userId') || s.userId === +q.get('userId'))).map(stockDto)
      .sort((a, b) => a.ownerName.localeCompare(b.ownerName, 'tr') || a.productName.localeCompare(b.productName, 'tr') || a.expiryDate.localeCompare(b.expiryDate)))],
    ['POST', /^\/stocks$/, (_, b) => {
      if (!(b.quantity > 0)) fail("Miktar 0'dan büyük olmalıdır."); if (!product(b.productId)) fail('Ürün katalogda bulunamadı.')
      const s = { id: nextId(), userId: isEng() && b.userId ? +b.userId : me().id, productId: +b.productId, batchNo: b.batchNo || null, quantity: +b.quantity, expiryDate: b.expiryDate }
      db().stocks.push(s); audit('StockItem', s.id, 'Oluşturuldu', { ProductId: String(s.productId), Quantity: String(s.quantity) }); persist(); return ok(stockDto(s), 'Stok eklendi.')
    }],
    ['PUT', /^\/stocks\/(\d+)$/, ([id], b) => { const s = db().stocks.find((x) => x.id === +id && canSee(x.userId)) || fail('Kayıt bulunamadı.', 404); audit('StockItem', s.id, 'Güncellendi', { Quantity: { eski: String(s.quantity), yeni: String(b.quantity) } }); s.quantity = +b.quantity; persist(); return ok(stockDto(s), 'Stok güncellendi.') }],
    ['DELETE', /^\/stocks\/(\d+)$/, ([id]) => { const s = db().stocks.find((x) => x.id === +id && canSee(x.userId)) || fail('Kayıt bulunamadı.', 404); db().stocks = db().stocks.filter((x) => x !== s); audit('StockItem', s.id, 'Silindi'); persist(); return ok(null, 'Stok kaydı silindi.') }],
    ['GET', /^\/templates$/, (_, __, q) => ok(db().templates.filter((t) => !q.get('crop') || t.crop === q.get('crop')).map(templateDto))],
    ['POST', /^\/templates$/, (_, b) => { engOnly(); if (!b.name?.trim() || !b.items?.length) fail('Şablon adı ve en az bir ürün gerekli.'); const t = { ...b, id: nextId() }; db().templates.push(t); audit('PrescriptionTemplate', t.id, 'Oluşturuldu', { Name: t.name }); persist(); return ok(templateDto(t), 'Şablon kaydedildi.') }],
    ['DELETE', /^\/templates\/(\d+)$/, ([id]) => { engOnly(); db().templates = db().templates.filter((t) => t.id !== +id); audit('PrescriptionTemplate', +id, 'Silindi'); persist(); return ok(null, 'Şablon silindi.') }],
    ['GET', /^\/prescriptions$/, (_, __, q) => { const list = visible().filter((p) => (!q.get('status') || p.status === q.get('status')) && (!q.get('fieldId') || p.fieldId === +q.get('fieldId'))); persist(); return ok(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((p) => dto(p))) }],
    ['GET', /^\/prescriptions\/(\d+)$/, ([id]) => { const p = get(id); return ok(dto(p, p.status === 'Taslak' ? validate(field(p.fieldId), p.target, p.areaDecare, p.items) : [])) }],
    ['POST', /^\/prescriptions\/check$/, (_, b) => ok(check(b))],
    ['POST', /^\/prescriptions$/, (_, b) => {
      const r = check(b), errs = r.issues.filter((i) => i.level === 'Hata')
      if (!b.items?.length || !(b.areaDecare > 0) || b.items.some((i) => !(i.dosePerDecare > 0))) fail(errs[0]?.message || 'Reçete eksik.')
      if (b.approve && errs.length) fail('Onaylanamaz: ' + errs[0].message)
      const f = field(b.fieldId), now = new Date().toISOString()
      const p = { id: nextId(), fieldId: f.id, crop: f.crop, target: b.target?.trim() || null, areaDecare: +b.areaDecare, appliedAreaDecare: 0, status: b.approve ? 'Onaylandi' : 'Taslak',
        validFrom: b.validFrom, validUntil: b.validUntil, note: b.note || null, createdById: me().id, approvedById: b.approve ? me().id : null, approvedAt: b.approve ? now : null, createdAt: now, templateId: b.templateId ?? null,
        items: b.items.map((i) => ({ id: nextId(), productId: +i.productId, dosePerDecare: +i.dosePerDecare, totalQuantity: Math.round(i.dosePerDecare * b.areaDecare * 1000) / 1000, appliedQuantity: 0 })), applications: [] }
      db().prescriptions.push(p); audit('Prescription', p.id, 'Oluşturuldu', { Status: p.status, FieldId: String(p.fieldId), Target: p.target }); persist()
      return ok(dto(p), b.approve ? 'Reçete onaylandı.' : 'Reçete taslak olarak kaydedildi.')
    }],
    ['POST', /^\/prescriptions\/(\d+)\/approve$/, ([id]) => {
      engOnly(); const p = get(id); if (p.status !== 'Taslak') fail('Sadece taslak reçeteler onaylanabilir.')
      const err = validate(field(p.fieldId), p.target, p.areaDecare, p.items).find((i) => i.level === 'Hata'); if (err) fail('Onaylanamaz: ' + err.message)
      if (p.validUntil < today()) fail('Geçerlilik süresi geçmiş reçete onaylanamaz.')
      Object.assign(p, { status: 'Onaylandi', approvedById: me().id, approvedAt: new Date().toISOString() }); audit('Prescription', p.id, 'Güncellendi', { Status: { eski: 'Taslak', yeni: 'Onaylandi' } }); persist(); return ok(dto(p), 'Reçete onaylandı.')
    }],
    ['POST', /^\/prescriptions\/(\d+)\/cancel$/, ([id]) => {
      engOnly(); const p = get(id); if (['Tamamlandi', 'IptalEdildi'].includes(p.status)) fail('Tamamlanmış veya iptal edilmiş reçete iptal edilemez.')
      audit('Prescription', p.id, 'Güncellendi', { Status: { eski: p.status, yeni: 'IptalEdildi' } }); p.status = 'IptalEdildi'; persist(); return ok(dto(p), 'Reçete iptal edildi.')
    }],
    ['DELETE', /^\/prescriptions\/(\d+)$/, ([id]) => { engOnly(); const p = get(id); if (p.status !== 'Taslak') fail('Sadece taslak reçete silinebilir; diğerleri iptal edilir (denetim izi korunur).'); db().prescriptions = db().prescriptions.filter((x) => x !== p); audit('Prescription', p.id, 'Silindi'); persist(); return ok(null, 'Taslak silindi.') }],
    ['POST', /^\/prescriptions\/(\d+)\/applications$/, ([id], b) => addApplication(id, b)],
    ['POST', /^\/prescriptions\/(\d+)\/template$/, ([id], b) => {
      engOnly(); const p = get(id)
      const t = { id: nextId(), name: b.name, crop: p.crop, target: p.target, validDays: Math.round((new Date(p.validUntil) - new Date(p.validFrom)) / 864e5), note: p.note, items: p.items.map((i) => ({ productId: i.productId, dosePerDecare: i.dosePerDecare })) }
      db().templates.push(t); audit('PrescriptionTemplate', t.id, 'Oluşturuldu', { Name: t.name }); persist(); return ok(templateDto(t), 'Şablon kaydedildi.')
    }],
    ['GET', /^\/audit$/, (_, __, q) => { engOnly(); return ok(db().audit.filter((a) => (!q.get('entity') || a.entityName === q.get('entity')) && (!q.get('entityId') || a.entityId === +q.get('entityId'))).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id).slice(0, +(q.get('take') || 100))) }],
    ['GET', /^\/fields\/(\d+)\/phi$/, ([id]) => { c.getField(id); return ok(phi(id)) }],
    ['GET', /^\/fields\/(\d+)\/scorecard$/, ([id]) => {
      const f = c.getField(id), from = d(-365)
      const list = visible().filter((p) => p.fieldId === +id && p.validFrom >= from).sort((a, b) => a.validFrom.localeCompare(b.validFrom))
      const apps = list.flatMap((p) => p.applications), totals = {}
      apps.flatMap((a) => a.items).forEach((i) => { const p = product(i.productId), k = `${p.activeIngredient || p.name} (${p.unit})`; totals[k] = (totals[k] || 0) + i.quantity })
      return ok({ field: c.fieldDto(f), season: `${new Date(from).toLocaleDateString('tr-TR')} – ${new Date().toLocaleDateString('tr-TR')}`, phi: phi(id), prescriptions: list.map((p) => dto(p)),
        applicationCount: apps.length, flaggedApplicationCount: apps.filter((a) => a.flags.some((x) => x.level !== 'Bilgi')).length, activeIngredientTotals: totals })
    }],
    { phi, refreshDerived: () => db().products.forEach(derive) },
  ]
}
