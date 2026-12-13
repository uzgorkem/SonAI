// Canlı mesajlaşmanın önizleme taklidi. Kurallar backend (ChatManager) ile aynıdır.
// "Anlık" olaylar chatBus üzerinden yayılır; önizlemede karşı taraf kısa bir otomatik yanıt verir.

export const chatBus = new EventTarget()
const emit = (type, userIds, data) => chatBus.dispatchEvent(new CustomEvent('chat', { detail: { type, userIds, data } }))

const STATUS = { Taslak: 'Taslak', Onaylandi: 'Onaylandı', KismenUygulandi: 'Kısmen uygulandı', Tamamlandi: 'Tamamlandı', SuresiDoldu: 'Süresi doldu', IptalEdildi: 'İptal edildi' }
const AUTO_REPLY = {
  Engineer: ['Mesajınızı aldım, kontrol edip dönüyorum.', 'Tamam, yarın bölgedeyim, uğrarım.', 'Fotoğraf da gönderebilirseniz daha net söylerim.'],
  Farmer: ['Tamam hocam, teşekkürler.', 'Anladım, öyle yapacağım.', 'Yarın sabah tarladayım, bekliyorum.'],
}

export function seedChat(db) {
  if (db.conversations) return false
  const eng = db.users.find((u) => u.role === 'Engineer'), farmer = db.users.find((u) => u.role === 'Farmer')
  const field = db.fields.find((f) => f.userId === farmer.id)
  const t = Date.now() - 26 * 3600e3, at = (m) => new Date(t + m * 60e3).toISOString()
  let id = 0
  const M = (senderId, text, m, read, ref = null) => ({ id: ++id, conversationId: 1, senderId, text, refType: ref?.[0] ?? null, refId: ref?.[1] ?? null, createdAt: at(m), readAt: read ? at(m + 3) : null })
  db.messages = [
    ...(field ? [M(farmer.id, null, 0, true, ['Arazi', field.id])] : []),
    M(farmer.id, 'Hocam merhaba, bu tarlada yapraklarda sararma başladı. Gelip bakabilir misiniz?', 1, true),
    M(eng.id, 'Merhaba, yarın sabah bölgedeyim, uğrarım. Sararma alt yapraklardan mı başladı?', 20, true),
    M(farmer.id, 'Evet, alt yapraklardan. Son sulamadan sonra arttı.', 25, true),
    M(eng.id, 'Azot eksikliği olabilir. Yarın toprak numunesi alalım, sonra reçeteyi yazarım.', 1500, false),
  ]
  db.conversations = [{ id: 1, farmerId: farmer.id, engineerId: eng.id, lastMessageAt: at(1500), lastMessagePreview: db.messages.at(-1).text }]
  return true
}

export function chatRoutes(c) {
  const { ok, fail, me, user, nextId, persist, canSee } = c
  const db = () => c.db()
  const mine = () => db().conversations.filter((x) => x.farmerId === me().id || x.engineerId === me().id)
  const getConv = (id) => mine().find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404)
  const other = (cv, uid = me().id) => user(cv.farmerId === uid ? cv.engineerId : cv.farmerId)
  const unread = (cv, uid = me().id) => db().messages.filter((m) => m.conversationId === cv.id && m.senderId !== uid && !m.readAt).length
  const convDto = (cv) => { const o = other(cv); return { id: cv.id, otherUserId: o.id, otherName: o.fullName, otherRole: o.role, otherCompany: o.companyName ?? null, otherDistrict: o.district ?? null, lastMessageAt: cv.lastMessageAt, lastMessagePreview: cv.lastMessagePreview, unreadCount: unread(cv) } }

  const rxVisible = (cv, eng) => db().prescriptions.filter((p) => db().fields.find((f) => f.id === p.fieldId)?.userId === cv.farmerId && (eng || p.status !== 'Taslak'))
  const fieldRef = (f) => ({ type: 'Arazi', id: f.id, title: f.name, subtitle: `${f.crop} · ${Math.round(f.areaDecare * 10) / 10} da` })
  const rxRef = (p) => ({ type: 'Recete', id: p.id, title: `Reçete #${p.id}${p.target ? ' · ' + p.target : ''}`, subtitle: `${db().fields.find((f) => f.id === p.fieldId)?.name} · ${STATUS[p.status] ?? p.status}` })
  const aiRef = (a) => ({ type: 'Teshis', id: a.id, title: a.topDiagnosis, subtitle: `${a.crop} · %${Math.round(a.confidence * 100)} olasılık` })
  const resolve = (t, id) => {
    const x = t === 'Arazi' ? db().fields.find((f) => f.id === id) : t === 'Recete' ? db().prescriptions.find((p) => p.id === id) : db().analyses.find((a) => a.id === id)
    return x ? (t === 'Arazi' ? fieldRef(x) : t === 'Recete' ? rxRef(x) : aiRef(x)) : { type: t, id, title: 'Silinmiş kayıt', subtitle: null }
  }
  const msgDto = (m) => ({ id: m.id, conversationId: m.conversationId, senderId: m.senderId, text: m.text, ref: m.refType ? resolve(m.refType, m.refId) : null, createdAt: m.createdAt, readAt: m.readAt })
  const preview = (d) => { const s = d.text ?? ({ Arazi: '📍 Arazi: ', Recete: '📋 ' }[d.ref.type] ?? '🔍 Teşhis: ') + d.ref.title; return s.length > 140 ? s.slice(0, 137) + '…' : s }

  const add = (cv, senderId, text, ref = null) => {
    const m = { id: nextId(), conversationId: cv.id, senderId, text, refType: ref?.type ?? null, refId: ref?.id ?? null, createdAt: new Date().toISOString(), readAt: null }
    db().messages.push(m)
    const dto = msgDto(m)
    cv.lastMessageAt = m.createdAt; cv.lastMessagePreview = preview(dto)
    persist(); emit('message', [cv.farmerId, cv.engineerId], dto)
    return dto
  }
  const markRead = (cv, readerId) => {
    const now = new Date().toISOString()
    const list = db().messages.filter((m) => m.conversationId === cv.id && m.senderId !== readerId && !m.readAt)
    list.forEach((m) => (m.readAt = now))
    const read = { conversationId: cv.id, readerId, readAt: now, count: list.length }
    if (list.length) { persist(); emit('read', [cv.farmerId === readerId ? cv.engineerId : cv.farmerId], read) }
    return read
  }
  // Önizleme: karşı taraf mesajı okur, yazıyor gösterir ve kısa bir yanıt verir.
  const autoReply = (cv) => {
    const o = other(cv)
    setTimeout(() => { markRead(cv, o.id); emit('typing', [me().id], { conversationId: cv.id, userId: o.id }) }, 1200)
    setTimeout(() => {
      const pool = AUTO_REPLY[o.role]
      add(cv, o.id, pool[db().messages.filter((m) => m.conversationId === cv.id).length % pool.length])
    }, 3200)
  }

  return [
    ['GET', /^\/chat\/contacts$/, () => {
      const role = me().role === 'Engineer' ? 'Farmer' : 'Engineer'
      return ok(db().users.filter((u) => u.role === role && (role === 'Engineer' || canSee(u.id))).sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr')).map((u) => ({
        userId: u.id, name: u.fullName, role: u.role, companyName: u.companyName ?? null, district: u.district ?? null,
        conversationId: mine().find((cv) => other(cv).id === u.id)?.id ?? null,
      })))
    }],
    ['GET', /^\/chat\/conversations$/, () => ok([...mine()].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt)).map(convDto))],
    ['GET', /^\/chat\/conversations\/(\d+)$/, ([id]) => ok(convDto(getConv(id)))],
    ['POST', /^\/chat\/open\/(\d+)$/, ([uid]) => {
      const o = user(+uid) || fail('Kullanıcı bulunamadı.')
      const eng = me().role === 'Engineer'
      if (o.role !== (eng ? 'Farmer' : 'Engineer')) fail(eng ? 'Mühendis yalnızca çiftçilerle mesajlaşabilir.' : 'Çiftçi yalnızca mühendislerle mesajlaşabilir.')
      const farmerId = eng ? o.id : me().id, engineerId = eng ? me().id : o.id
      let cv = db().conversations.find((x) => x.farmerId === farmerId && x.engineerId === engineerId)
      if (!cv && eng && !canSee(farmerId)) fail('Bu çiftçiyle onaylı bağlantınız yok. Çiftçi sizi takip edip onayladığınızda mesaj başlatabilirsiniz.')
      if (me().role === 'Admin') fail('Mesajlaşma çiftçi ve mühendisler içindir.')
      if (!cv) { cv = { id: nextId(), farmerId, engineerId, lastMessageAt: new Date().toISOString(), lastMessagePreview: null }; db().conversations.push(cv); persist() }
      return ok(convDto(cv))
    }],
    ['GET', /^\/chat\/conversations\/(\d+)\/messages$/, ([id], _, q) => {
      const cv = getConv(id), before = q.get('before'), take = Math.min(Math.max(+(q.get('take') || 50), 1), 100)
      const list = db().messages.filter((m) => m.conversationId === cv.id && (!before || m.id < +before)).sort((a, b) => a.id - b.id)
      return ok(list.slice(-take).map(msgDto))
    }],
    ['POST', /^\/chat\/conversations\/(\d+)\/messages$/, ([id], b) => {
      const cv = getConv(id)
      const text = b.text?.trim() || null
      if (!text && !b.refType) fail('Boş mesaj gönderilemez.')
      if (text?.length > 2000) fail('Mesaj en fazla 2000 karakter olabilir.')
      let ref = null
      if (b.refType) {
        const eng = me().role === 'Engineer'
        const okRef = b.refType === 'Arazi' ? db().fields.some((f) => f.id === +b.refId && f.userId === cv.farmerId)
          : b.refType === 'Recete' ? rxVisible(cv, eng).some((p) => p.id === +b.refId)
            : db().analyses.some((a) => a.id === +b.refId && a.userId === cv.farmerId)
        if (!okRef) fail('Eklenen kayıt bu sohbetteki çiftçiye ait değil veya bulunamadı.')
        ref = { type: b.refType, id: +b.refId }
      }
      const dto = add(cv, me().id, text, ref)
      autoReply(cv)
      return ok(dto, 'Mesaj gönderildi.')
    }],
    ['POST', /^\/chat\/conversations\/(\d+)\/read$/, ([id]) => ok(markRead(getConv(id), me().id))],
    ['GET', /^\/chat\/conversations\/(\d+)\/shareables$/, ([id]) => {
      const cv = getConv(id), eng = me().role === 'Engineer'
      if (!canSee(cv.farmerId)) return ok({ fields: [], prescriptions: [], analyses: [] })
      return ok({
        fields: db().fields.filter((f) => f.userId === cv.farmerId).sort((a, b) => a.name.localeCompare(b.name, 'tr')).map(fieldRef),
        prescriptions: rxVisible(cv, eng).sort((a, b) => b.id - a.id).slice(0, 30).map(rxRef),
        analyses: db().analyses.filter((a) => a.userId === cv.farmerId).sort((a, b) => b.id - a.id).slice(0, 30).map(aiRef),
      })
    }],
    ['GET', /^\/chat\/unread$/, () => ok(mine().reduce((s, cv) => s + unread(cv), 0))],
  ]
}
