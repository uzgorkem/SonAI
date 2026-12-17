// Önizleme (VITE_DEMO): takvim, hatırlatıcılar, destek/hibe/sigorta programları ve poliçeler.
// Backend'deki CalendarBuilder ve SupportEligibility ile aynı kurallar.
import { addDays, isoDay } from '../lib/reminders'

const MIN = 'Tarım ve Orman Bakanlığı'
const STAMP = 'Aralık 2026 itibarıyla derlendi. Başvurmadan önce il/ilçe tarım müdürlüğünden ya da TARSİM acentesinden doğrulayın.'
const FRUITS = 'Elma, Armut, Ayva, Kayısı, Şeftali, Nektarin, Erik, Kiraz, Vişne, Ceviz, Badem, Fındık, Nar, İncir, Kivi, Trabzon hurması, Kestane, Muşmula, Kızılcık, Kuşburnu, Alıç, Keçiboynuzu, Muz, Üzüm'
const P = (id, o) => ({ id, institution: MIN, summary: '', amount: null, applyStart: null, applyEnd: null, dateNote: null, crops: null, provinces: null, minAge: null, maxAge: null, requiresCks: false, minDecare: null, howToApply: null, url: 'https://www.tarimorman.gov.tr', source: STAMP, isActive: true, updatedAt: new Date().toISOString(), ...o })

export function seedPlanning(db) {
  if (db.programs) return
  db.programs = [
    P(1, { kind: 'Destek', title: 'ÇKS kaydı ve 2026 üretim yılı destek başvurusu', institution: MIN + ' (il/ilçe müdürlükleri)', summary: 'Alan bazlı destekler (mazot, gübre, toprak analizi) ve ürün desteklerinin çoğu Çiftçi Kayıt Sistemi (ÇKS) kaydıyla alınır. Kaydınızı ve ürün beyanınızı son günden önce güncelleyin.', applyEnd: '2026-12-31', dateNote: "Birçok il müdürlüğü 31 Aralık 2026'yı son gün olarak duyurdu; bazı ürünlerde tarih farklı olabilir.", howToApply: 'Kimlik ile il/ilçe tarım müdürlüğüne gidin.\nTapu ya da kira sözleşmesini götürün.\nEktiğiniz ürünleri arazi arazi beyan edin.', source: 'İl tarım ve orman müdürlüğü duyuruları. ' + STAMP }),
    P(2, { kind: 'Destek', title: 'Fark ödemesi desteği (hububat, baklagil, yağlı tohum)', summary: 'Belirli ürünleri üretip satan çiftçiye kilogram başına ek ödeme. Ödeme ÇKS kaydı ve ürün beyanı üzerinden yapılır.', amount: 'Ürüne göre kg başına; tutarlar her yıl tebliğle açıklanır', dateNote: 'Başvuru ve belge teslim tarihleri yıllık tebliğle açıklanır.', crops: 'Buğday, Arpa, Çavdar, Yulaf, Tritikale, Çeltik, Nohut, Mercimek, Kuru fasulye, Ayçiçeği, Kanola, Soya, Aspir, Mısır', requiresCks: true, howToApply: 'ÇKS kaydınızın güncel olduğundan emin olun.\nÜrün satış belgesini (fatura/müstahsil makbuzu) saklayın.' }),
    P(3, { kind: 'Hibe', title: 'Genç Çiftçi Projelerinin Desteklenmesi', summary: 'Kırsalda tarım yapmak isteyen gençlere hayvancılık ya da bitkisel üretim projesi için geri ödemesiz hibe.', amount: 'Proje başına hibe; tutar başvuru döneminde açıklanır', minAge: 18, maxAge: 40, dateNote: '2027 başvuru dönemi henüz açıklanmadı. Açıklanınca tarih buraya girilecek.', howToApply: 'İl müdürlüğüne proje başvurusu yapın.\nBaşvuru döneminde istenen belgeleri hazırlayın.' }),
    P(4, { kind: 'Hibe', title: 'Kırsal Kalkınma Yatırımları (makine ve ekipman hibesi)', summary: 'Tarım makinesi, sulama ekipmanı gibi yatırımlarda maliyetin bir kısmı hibe olarak karşılanır.', amount: "Yatırım tutarının yaklaşık %50'si (programa göre değişir)", requiresCks: true, dateNote: '2027 başvuru dönemi henüz açıklanmadı. Açıklanınca tarih buraya girilecek.', howToApply: 'Proforma fatura alın.\nİl müdürlüğüne başvuru dosyası verin.' }),
    P(5, { kind: 'Sigorta', title: 'TARSİM don teminatı (meyve ve sebze)', institution: 'TARSİM', summary: "Kış ve ilkbahar donuna karşı ürün sigortası. Primin büyük kısmını devlet öder; destek size değil doğrudan TARSİM'e gider.", amount: "%70 devlet prim desteği (10.000 TL primin 7.000 TL'sini devlet öder)", applyStart: '2027-01-01', dateNote: "2027 oranları 1 Ocak 2027'den geçerli. Son poliçe kabul tarihi ürün, il ve ilçeye göre değişir; don dönemi başlamadan yaptırın.", crops: FRUITS + ', Domates, Biber, Patlıcan, Patates, Karpuz, Kavun, Kabak, Enginar, Şeker pancarı', requiresCks: true, howToApply: "Bir sigorta acentesine ya da bankanıza gidin.\nÇKS kaydınızın güncel olması gerekir.\nPoliçe tarihlerini SonAI'ye girin, bitmeden hatırlatalım.", url: 'https://www.tarsim.gov.tr', source: 'Resmî Gazete, 10 Aralık 2026 tarihli 2027 tarım sigortaları kararı. ' + STAMP }),
    P(6, { kind: 'Sigorta', title: 'TARSİM bitkisel ürün sigortası (dolu, fırtına, sel, yangın)', institution: 'TARSİM', summary: 'Dolu, fırtına, hortum, yangın, sel ve benzeri risklere karşı tüm bitkisel ürünler için sigorta.', amount: '%50 devlet prim desteği', applyStart: '2027-01-01', requiresCks: true, dateNote: 'Ekimden sonra ve hasattan önce yaptırılabilir; ürün bazında son tarihler için acentenize sorun.', howToApply: 'Bir sigorta acentesine ya da bankanıza gidin.\nÇKS kaydınızın güncel olması gerekir.', url: 'https://www.tarsim.gov.tr' }),
    P(7, { kind: 'Sigorta', title: 'Köy bazlı kuraklık verim sigortası (kuru tarım)', institution: 'TARSİM', summary: 'Kuru tarımda kuraklık ve iklim kaynaklı verim kaybına karşı köy ortalamasına göre sigorta.', amount: '%70 devlet prim desteği', applyStart: '2027-01-01', requiresCks: true, crops: 'Buğday, Arpa, Çavdar, Yulaf, Tritikale, Nohut, Kırmızı mercimek, Yeşil mercimek, Ayçiçeği', provinces: 'Tekirdağ, Kayseri, Şanlıurfa', dateNote: "Pilot uygulama: Tekirdağ, Kayseri ve Şanlıurfa'nın tamamı ile başka illerde seçili ilçeler. İlçeniz için acentenize sorun.", url: 'https://www.tarsim.gov.tr' }),
  ]
  const t = isoDay()
  const R = (id, fieldId, type, title, n, before, note = null, done = false) => ({ id, userId: 2, fieldId, type, title, date: addDays(t, n), remindDaysBefore: before, note, doneAt: done ? new Date().toISOString() : null })
  db.reminders = [
    R(9001, 1, 'Ilaclama', 'Yabancı ot kontrolü', -4, 1, 'Geniş yapraklılar için tarlayı gez.', true),
    R(9002, 1, 'Gubreleme', 'Üst gübre (üre)', 3, 1, 'Yağıştan hemen önce atılırsa iyi olur. 10 kg/da.'),
    R(9003, 1, 'Ilaclama', 'Süne kontrolü', 80, 3, 'Ova inişinde tarlayı gez, eşik aşılırsa mühendise yaz.'),
    R(9004, 2, 'ToprakIsleme', 'Mısır tarlası sürümü', 95, 3),
    R(9005, 2, 'Ekim', 'Mısır ekimi', 125, 7, "Toprak sıcaklığı 10°C'yi geçince."),
  ]
  db.policies = [{ id: 9101, userId: 2, fieldId: 1, policyNo: 'TRS-2026-0048213', company: 'Örnek Sigorta A.Ş.', crop: 'Buğday', coverage: 'Dolu, fırtına, sel, yangın', startDate: addDays(t, -340), endDate: addDays(t, 25), note: 'Örnek poliçe (demo).' }]
  const mehmet = db.users.find((u) => u.id === 2)
  if (mehmet) Object.assign(mehmet, { birthYear: mehmet.birthYear ?? 1988, cksRegistered: mehmet.cksRegistered ?? true })
}

const LABEL = { Ekim: 'Ekim / dikim', Gubreleme: 'Gübreleme', Ilaclama: 'İlaçlama', Sulama: 'Sulama', Hasat: 'Hasat', Capalama: 'Çapalama', Budama: 'Budama', ToprakIsleme: 'Toprak işleme', Diger: 'Diğer iş' }
const KIND_LABEL = { Destek: 'Destek', Hibe: 'Hibe', Sigorta: 'Sigorta' }
const norm = (s) => (s ?? '').trim().toLocaleLowerCase('tr-TR')
const split = (s) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean)
const dn = (a, b) => Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 86400000)
const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('tr-TR')

export function evaluate(p, u, fields, today) {
  const checks = []
  const crops = new Set(split(p.crops).map(norm)), provs = new Set(split(p.provinces).map(norm))
  const matching = fields.filter((f) => !crops.size || crops.has(norm(f.crop)))
  if (crops.size) {
    if (!fields.length) checks.push({ label: 'Ürün', ok: null, detail: 'Henüz arazi eklemediniz; ektiğiniz ürüne göre kontrol edilecek.' })
    else if (matching.length) checks.push({ label: 'Ürün', ok: true, detail: `${[...new Set(matching.map((f) => f.crop))].join(', ')} kapsamda.` })
    else checks.push({ label: 'Ürün', ok: false, detail: `Ektiğiniz ürünler kapsamda değil. Kapsam: ${split(p.crops).length} ürün.` })
  }
  if (provs.size) {
    const mine = [...new Set([...matching.map((f) => f.city), u.city].filter(Boolean))]
    const hit = mine.find((c) => provs.has(norm(c)))
    checks.push(hit ? { label: 'İl', ok: true, detail: `${hit} kapsamda.` } : mine.length ? { label: 'İl', ok: false, detail: `${mine.join(', ')} bu programın illeri arasında değil.` } : { label: 'İl', ok: null, detail: 'İliniz bilinmiyor.' })
  }
  if (p.minDecare > 0) {
    const total = matching.reduce((a, f) => a + f.areaDecare, 0)
    checks.push(!fields.length ? { label: 'Alan', ok: null, detail: `En az ${f1(p.minDecare)} dönüm gerekiyor.` } : { label: 'Alan', ok: total >= p.minDecare, detail: total >= p.minDecare ? `${f1(total)} dönüm (en az ${f1(p.minDecare)}).` : `${f1(total)} dönüm; en az ${f1(p.minDecare)} dönüm gerekiyor.` })
  }
  if (p.minAge != null || p.maxAge != null) {
    const range = p.minAge != null && p.maxAge != null ? `${p.minAge}-${p.maxAge} yaş` : p.minAge != null ? `en az ${p.minAge} yaş` : `en çok ${p.maxAge} yaş`
    if (u.birthYear == null) checks.push({ label: 'Yaş', ok: null, detail: `${range} şartı var. Doğum yılınızı girin.` })
    else { const age = +today.slice(0, 4) - u.birthYear, okk = (p.minAge == null || age >= p.minAge) && (p.maxAge == null || age <= p.maxAge); checks.push({ label: 'Yaş', ok: okk, detail: okk ? `${age} yaş (${range}).` : `${age} yaş; ${range} şartı var.` }) }
  }
  if (p.requiresCks) {
    checks.push(u.cksRegistered === true ? { label: 'ÇKS kaydı', ok: true, detail: 'Çiftçi Kayıt Sistemi kaydınız var.' }
      : u.cksRegistered === false ? { label: 'ÇKS kaydı', ok: false, detail: 'Çiftçi Kayıt Sistemi (ÇKS) kaydı gerekiyor. İl/ilçe tarım müdürlüğüne başvurun.' }
        : { label: 'ÇKS kaydı', ok: null, detail: 'ÇKS kaydınız olup olmadığını belirtin.' })
  }
  const status = checks.some((c) => c.ok === false) ? 'UygunDegil' : checks.some((c) => c.ok === null) ? 'BilgiEksik' : 'Uygun'
  return { status, checks, matchingFields: matching.map((f) => f.name) }
}

function phase(p, today) {
  if (p.applyEnd && p.applyEnd < today) return ['Kapandi', null]
  if (p.applyStart && p.applyStart > today) return ['Yakinda', dn(p.applyStart, today)]
  if (p.applyEnd) return ['Acik', dn(p.applyEnd, today)]
  return p.applyStart ? ['Acik', null] : ['Belirsiz', null]
}

export function planningRoutes({ db: D, ok, fail, me, isEng, user }) {
  const db = () => { const x = D(); if (!x.programs) seedPlanning(x); return x }
  const save = () => { try { localStorage.setItem('sonai.demo.v1', JSON.stringify(D())) } catch { /* yok */ } }
  const fieldsOf = (uid) => db().fields.filter((f) => f.userId === uid).map((f) => ({ ...f, city: f.city ?? user(f.userId)?.city }))
  const farmerCtx = () => (me().role === 'Farmer' ? [me(), fieldsOf(me().id)] : [null, []])
  const progDto = (p) => {
    const t = isoDay(), [ph, left] = phase(p, t), [u, fs] = farmerCtx()
    return { ...p, crops: split(p.crops), provinces: split(p.provinces), phase: ph, daysLeft: left, eligibility: u ? evaluate(p, u, fs, t) : null }
  }
  const remDto = (r) => ({ ...r, fieldName: db().fields.find((f) => f.id === r.fieldId)?.name ?? null })
  const myRem = (id) => db().reminders.find((r) => r.id === +id && r.userId === me().id) || fail('Kayıt bulunamadı.', 404)
  const nextId = () => ++db().seq
  const cleanRem = (b) => {
    if (!b.type) fail('İş türünü seçiniz.')
    if (!b.date) fail('Tarih seçiniz.')
    if (b.fieldId && !db().fields.some((f) => f.id === +b.fieldId && f.userId === me().id)) fail('Arazi bulunamadı.')
    return { fieldId: b.fieldId ? +b.fieldId : null, type: b.type, title: b.title?.trim() || LABEL[b.type], date: b.date, remindDaysBefore: +b.remindDaysBefore || 0, note: b.note?.trim() || null }
  }

  const calendar = (from, to) => {
    const today = isoDay(), u = me(), eng = u.role === 'Engineer'
    const linked = new Set((db().follows ?? []).filter((l) => l.engineerId === u.id && l.status === 'Onaylandi').map((l) => l.farmerId))
    const fields = db().fields.filter((f) => (eng ? linked.has(f.userId) : f.userId === u.id))
    const fid = new Set(fields.map((f) => f.id))
    const inR = (d) => d && d >= from && d <= to
    const out = []
    for (const r of db().reminders.filter((x) => x.userId === u.id && inR(x.date))) {
      const late = !r.doneAt && r.date < today, f = fields.find((x) => x.id === r.fieldId)
      out.push({ key: `g${r.id}`, kind: 'Gorev', date: r.date, title: r.title, text: late ? 'Tarihi geçti, yapıldıysa işaretleyin.' : r.note, fieldId: r.fieldId, fieldName: f?.name ?? null, link: r.fieldId ? `/arazi/${r.fieldId}` : null, level: late ? 'danger' : 'info', done: !!r.doneAt, remindOffsets: r.remindDaysBefore > 0 ? [r.remindDaysBefore, 0] : [0], reminderId: r.id, taskType: r.type })
    }
    for (const p of (db().prescriptions ?? []).filter((x) => fid.has(x.fieldId) && ['Onaylandi', 'KismenUygulandi'].includes(x.status) && inR(x.validUntil))) {
      const f = fields.find((x) => x.id === p.fieldId)
      out.push({ key: `r${p.id}`, kind: 'Recete', date: p.validUntil, title: `Reçete son günü: ${f?.name}`, text: `${eng ? `${user(f.userId)?.fullName} · ` : ''}${p.target || p.crop} için ${f1(p.areaDecare - p.appliedAreaDecare)} dönüm uygulanmadı.`, fieldId: p.fieldId, fieldName: f?.name, link: `/receteler/${p.id}`, level: dn(p.validUntil, today) <= 3 ? 'danger' : 'warning', done: false, remindOffsets: [3, 0] })
    }
    if (!eng) {
      const fs = fieldsOf(u.id)
      for (const p of db().programs.filter((x) => x.isActive && (inR(x.applyEnd) || inR(x.applyStart)))) {
        const e = evaluate(p, u, fs, today)
        if (e.status === 'UygunDegil') continue
        const text = e.status === 'BilgiEksik' ? 'Uygunluk için bilgi eksik; kontrol edin.' : 'Uygun görünüyorsunuz.'
        if (inR(p.applyStart) && p.applyStart > today) out.push({ key: `s${p.id}a`, kind: p.kind, date: p.applyStart, title: `${KIND_LABEL[p.kind]} başvurusu açılıyor: ${p.title}`, text, fieldId: null, fieldName: null, link: `/destekler/${p.id}`, level: 'info', done: false, remindOffsets: [0] })
        if (inR(p.applyEnd)) out.push({ key: `s${p.id}`, kind: p.kind, date: p.applyEnd, title: `Son başvuru günü: ${p.title}`, text, fieldId: null, fieldName: null, link: `/destekler/${p.id}`, level: dn(p.applyEnd, today) <= 7 ? 'danger' : 'warning', done: false, remindOffsets: [7, 1] })
      }
      for (const p of db().policies.filter((x) => x.userId === u.id && inR(x.endDate))) {
        const f = fields.find((x) => x.id === p.fieldId)
        out.push({ key: `p${p.id}`, kind: 'Police', date: p.endDate, title: `Sigorta poliçesi bitiyor: ${f?.name ?? p.crop ?? p.policyNo ?? 'poliçe'}`, text: 'Yenilemezseniz don, dolu ve fırtına zararı karşılanmaz.', fieldId: p.fieldId, fieldName: f?.name ?? null, link: '/sigorta', level: dn(p.endDate, today) <= 7 ? 'danger' : 'warning', done: false, remindOffsets: [30, 7, 1] })
      }
    }
    const order = (e) => `${e.date}${e.done ? 1 : 0}${e.kind}`
    return out.sort((a, b) => order(a).localeCompare(order(b)))
  }

  const policyDto = (p) => {
    const t = isoDay(), left = dn(p.endDate, t), f = db().fields.find((x) => x.id === p.fieldId)
    return { ...p, fieldName: f?.name ?? null, crop: p.crop ?? f?.crop ?? null, status: p.startDate > t ? 'Baslamadi' : left < 0 ? 'Bitti' : left <= 30 ? 'Bitiyor' : 'Aktif', daysLeft: left }
  }
  const cleanPolicy = (b) => {
    if (me().role !== 'Farmer') fail('Bu işlem için yetkiniz yok.', 403)
    if (!(b.endDate > b.startDate)) fail('Bitiş tarihi başlangıçtan sonra olmalı.')
    if (!b.fieldId && !b.crop?.trim()) fail('Arazi ya da ürün seçiniz.')
    const c = (s) => s?.trim() || null
    return { fieldId: b.fieldId ? +b.fieldId : null, policyNo: c(b.policyNo), company: c(b.company), crop: c(b.crop), coverage: c(b.coverage), startDate: b.startDate, endDate: b.endDate, note: c(b.note) }
  }
  const myPolicy = (id) => db().policies.find((p) => p.id === +id && p.userId === me().id) || fail('Kayıt bulunamadı.', 404)
  const admin = () => me().role === 'Admin' || fail('Bu işlem için yetkiniz yok.', 403)
  const cleanProg = (b) => {
    if (!b.title?.trim()) fail('Program adı zorunludur.')
    if (b.applyStart && b.applyEnd && b.applyEnd < b.applyStart) fail('Bitiş tarihi başlangıçtan önce olamaz.')
    const c = (s) => (typeof s === 'string' ? s.trim() || null : s ?? null), l = (s) => split(s).join(', ') || null
    return { kind: b.kind, title: b.title.trim(), institution: c(b.institution) ?? '', summary: c(b.summary) ?? '', amount: c(b.amount), applyStart: b.applyStart || null, applyEnd: b.applyEnd || null, dateNote: c(b.dateNote), crops: l(b.crops), provinces: l(b.provinces), minAge: b.minAge, maxAge: b.maxAge, requiresCks: !!b.requiresCks, minDecare: b.minDecare > 0 ? b.minDecare : null, howToApply: c(b.howToApply), url: c(b.url), source: c(b.source), isActive: !!b.isActive, updatedAt: new Date().toISOString() }
  }

  return [
    ['GET', /^\/calendar$/, (_, __, q) => ok(calendar(q.get('from') ?? addDays(isoDay(), -30), q.get('to') ?? addDays(isoDay(), 180)))],
    ['GET', /^\/calendar\/reminders$/, () => ok(db().reminders.filter((r) => r.userId === me().id).sort((a, b) => a.date.localeCompare(b.date)).map(remDto))],
    ['POST', /^\/calendar\/reminders$/, (_, b) => { const r = { id: nextId(), userId: me().id, doneAt: null, ...cleanRem(b) }; db().reminders.push(r); save(); return ok(remDto(r), 'Hatırlatıcı eklendi.') }],
    ['PUT', /^\/calendar\/reminders\/(\d+)$/, ([id], b) => { const r = myRem(id); Object.assign(r, cleanRem(b)); save(); return ok(remDto(r), 'Hatırlatıcı güncellendi.') }],
    ['POST', /^\/calendar\/reminders\/(\d+)\/done$/, ([id], _, q) => {
      const r = myRem(id), was = !!r.doneAt
      r.doneAt = new Date().toISOString()
      if (!was && q.get('log') === 'true' && r.fieldId) {
        db().activities.push({ id: nextId(), fieldId: r.fieldId, type: r.type, date: isoDay(), product: null, dose: null, note: `Takvimden: ${r.title}${r.note ? `. ${r.note}` : ''}`, photoUrl: null, createdAt: new Date().toISOString() })
        save(); return ok(remDto(r), 'Yapıldı. Arazinin uygulama geçmişine de eklendi.')
      }
      save(); return ok(remDto(r), 'Yapıldı olarak işaretlendi.')
    }],
    ['DELETE', /^\/calendar\/reminders\/(\d+)\/done$/, ([id]) => { const r = myRem(id); r.doneAt = null; save(); return ok(remDto(r), 'Yapılmadı olarak işaretlendi.') }],
    ['DELETE', /^\/calendar\/reminders\/(\d+)$/, ([id]) => { const r = myRem(id); db().reminders = db().reminders.filter((x) => x !== r); save(); return ok(null, 'Hatırlatıcı silindi.') }],

    ['GET', /^\/supportprograms\/profile$/, () => { const u = me(); return ok({ birthYear: u.birthYear ?? null, cksRegistered: u.cksRegistered ?? null }) }],
    ['PUT', /^\/supportprograms\/profile$/, (_, b) => {
      const y = new Date().getFullYear()
      if (b.birthYear != null && (b.birthYear < y - 100 || b.birthYear > y - 16)) fail('Doğum yılı geçersiz.')
      const u = me(); u.birthYear = b.birthYear ?? null; u.cksRegistered = b.cksRegistered ?? null; save()
      return ok({ birthYear: u.birthYear, cksRegistered: u.cksRegistered }, 'Bilgileriniz kaydedildi.')
    }],
    ['GET', /^\/supportprograms$/, (_, __, q) => {
      const kind = q.get('kind'), all = q.get('all') === 'true' && me().role === 'Admin'
      const rank = { Acik: 0, Yakinda: 1, Belirsiz: 2, Kapandi: 3 }
      return ok(db().programs.filter((p) => (all || p.isActive) && (!kind || p.kind === kind)).map(progDto)
        .sort((a, b) => rank[a.phase] - rank[b.phase] || (a.eligibility?.status === 'UygunDegil') - (b.eligibility?.status === 'UygunDegil') || (a.applyEnd ?? '9999').localeCompare(b.applyEnd ?? '9999') || a.title.localeCompare(b.title, 'tr')))
    }],
    ['GET', /^\/supportprograms\/(\d+)$/, ([id]) => ok(progDto(db().programs.find((p) => p.id === +id && (p.isActive || me().role === 'Admin')) || fail('Kayıt bulunamadı.', 404)))],
    ['POST', /^\/supportprograms$/, (_, b) => { admin(); const p = { id: nextId(), ...cleanProg(b) }; db().programs.push(p); save(); return ok(progDto(p), 'Program eklendi.') }],
    ['PUT', /^\/supportprograms\/(\d+)$/, ([id], b) => { admin(); const p = db().programs.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404); Object.assign(p, cleanProg(b)); save(); return ok(progDto(p), 'Program güncellendi.') }],
    ['DELETE', /^\/supportprograms\/(\d+)$/, ([id]) => { admin(); db().programs = db().programs.filter((p) => p.id !== +id); save(); return ok(null, 'Program silindi.') }],

    ['GET', /^\/insurance$/, () => {
      if (isEng()) fail('Bu işlem için yetkiniz yok.', 403)
      const t = isoDay(), mine = db().policies.filter((p) => p.userId === me().id)
      const covered = new Set(mine.filter((p) => p.endDate >= t && p.fieldId).map((p) => p.fieldId))
      return ok({ policies: mine.sort((a, b) => b.endDate.localeCompare(a.endDate)).map(policyDto), uninsuredFields: db().fields.filter((f) => f.userId === me().id && !covered.has(f.id)).map((f) => ({ id: f.id, name: f.name, crop: f.crop, areaDecare: f.areaDecare })) })
    }],
    ['POST', /^\/insurance\/policies$/, (_, b) => { const p = { id: nextId(), userId: me().id, ...cleanPolicy(b) }; db().policies.push(p); save(); return ok(policyDto(p), 'Poliçe kaydedildi. Bitişinden önce hatırlatacağız.') }],
    ['PUT', /^\/insurance\/policies\/(\d+)$/, ([id], b) => { const p = myPolicy(id); Object.assign(p, cleanPolicy(b)); save(); return ok(policyDto(p), 'Poliçe güncellendi.') }],
    ['DELETE', /^\/insurance\/policies\/(\d+)$/, ([id]) => { const p = myPolicy(id); db().policies = db().policies.filter((x) => x !== p); save(); return ok(null, 'Poliçe silindi.') }],

    // Önizlemede sunucu yok: bildirimler uygulama açıkken yerel olarak gösterilir.
    ['GET', /^\/push\/key$/, () => ok({ publicKey: '', enabled: false })],
  ]
}
