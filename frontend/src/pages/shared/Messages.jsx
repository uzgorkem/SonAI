import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Bell, Check, CheckCheck, ClipboardList, MapPin, MessageSquarePlus, Paperclip, ScanSearch, Search, SendHorizontal, WifiOff, X } from 'lucide-react'
import { chatApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { useChat } from '../../context/ChatContext'
import { Button, Empty, ErrorBox, Sheet, Spinner, Tabs, cx, useLoad, useToast } from '../../components/ui'
import { LOC } from '../../i18n/core'

const REF = {
  Arazi: { icon: MapPin, label: 'Arazi', to: (id) => `/arazi/${id}` },
  Recete: { icon: ClipboardList, label: 'Reçete', to: (id) => `/receteler/${id}` },
  Teshis: { icon: ScanSearch, label: 'Teşhis', to: () => '/ai' },
}
const initials = (n) => n.replace('Zir. Müh.', '').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toLocaleUpperCase(LOC())
const time = (d) => new Date(d).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' })
const dayKey = (d) => new Date(d).toDateString()
const dayLabel = (d) => {
  const x = new Date(d), today = new Date(), y = new Date(); y.setDate(today.getDate() - 1)
  if (x.toDateString() === today.toDateString()) return 'Bugün'
  if (x.toDateString() === y.toDateString()) return 'Dün'
  return x.toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: x.getFullYear() === today.getFullYear() ? undefined : 'numeric' })
}
const shortWhen = (d) => (new Date(d).toDateString() === new Date().toDateString() ? time(d) : new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }))

const Avatar = ({ name, className }) => (
  <span className={cx('grid size-10 shrink-0 place-items-center rounded-full bg-forest-50 text-sm font-semibold text-forest-800', className)}>{initials(name)}</span>
)

/** Çiftçi ↔ mühendis canlı mesajlaşma: solda sohbetler, sağda açık sohbet (telefonda tek tek). */
export default function Messages() {
  const { id } = useParams()
  const convId = id ? +id : null
  return (
    <div className="md:grid md:h-[calc(100dvh-9rem)] md:grid-cols-[18rem_1fr] md:overflow-hidden md:rounded-xl md:border md:border-zinc-200 md:bg-white">
      <div className={cx('md:flex md:min-h-0 md:flex-col md:border-r md:border-zinc-200', convId && 'hidden')}>
        <ConversationList activeId={convId} />
      </div>
      {convId ? <Thread key={convId} id={convId} /> : (
        <div className="hidden place-items-center text-sm text-zinc-500 md:grid">Bir sohbet seçin veya yeni mesaj başlatın.</div>
      )}
    </div>
  )
}

function ConversationList({ activeId }) {
  const { isEngineer } = useAuth()
  const { socket, state } = useChat()
  const list = useLoad(chatApi.conversations)
  const [picker, setPicker] = useState(false)
  const reload = list.reload

  useEffect(() => {
    if (!socket) return
    const fn = () => reload()
    socket.on('message', fn); socket.on('read', fn)
    window.addEventListener('sonai:chat-read', fn)
    return () => { socket.off('message', fn); socket.off('read', fn); window.removeEventListener('sonai:chat-read', fn) }
  }, [socket, reload])

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2 md:mb-0 md:border-b md:border-zinc-200 md:p-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight md:text-base">Mesajlar</h1>
          <p className="text-sm text-zinc-500 md:text-xs">{isEngineer ? 'Çiftçilerle birebir' : 'Mühendisinizle birebir'}, mesajlar kayıtlı kalır.</p>
        </div>
        <Button size="sm" onClick={() => setPicker(true)}><MessageSquarePlus className="size-4" />Yeni</Button>
      </div>
      {state !== 'connected' && state !== 'connecting' && (
        <p className="mb-2 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 md:m-2"><WifiOff className="size-4" />Canlı bağlantı yeniden kuruluyor…</p>
      )}
      <div className="md:min-h-0 md:flex-1 md:overflow-y-auto">
        {list.loading && !list.data ? <Spinner /> : list.error ? <ErrorBox error={list.error} /> : list.data.length === 0 ? (
          <Empty icon={MessageSquarePlus} title="Henüz mesaj yok">{isEngineer ? 'Bir çiftçiye yazarak başlayın.' : 'Mühendise yazarak başlayın.'}</Empty>
        ) : (
          <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white md:rounded-none md:border-0">
            {list.data.map((c) => (
              <li key={c.id}>
                <Link to={`/mesajlar/${c.id}`} className={cx('flex items-center gap-3 px-3 py-3 hover:bg-zinc-50', activeId === c.id && 'bg-forest-50/60')}>
                  <Avatar name={c.otherName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={cx('truncate text-sm', c.unreadCount ? 'font-semibold text-zinc-900' : 'font-medium text-zinc-800')}>{c.otherName}</p>
                      <span className="shrink-0 text-xs text-zinc-500">{c.lastMessagePreview ? shortWhen(c.lastMessageAt) : ''}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={cx('truncate text-sm', c.unreadCount ? 'text-zinc-900' : 'text-zinc-500')}>{c.lastMessagePreview ?? (c.otherCompany || c.otherDistrict || 'Yeni sohbet')}</p>
                      {c.unreadCount > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-forest-700 px-1.5 text-[11px] font-semibold text-white">{c.unreadCount}</span>}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ContactPicker open={picker} onClose={() => setPicker(false)} />
    </>
  )
}

function ContactPicker({ open, onClose }) {
  const { isEngineer } = useAuth()
  const { openWith } = useChat()
  const toast = useToast()
  const contacts = useLoad(() => (open ? chatApi.contacts() : Promise.resolve(null)), [open])
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const s = q.trim().toLocaleLowerCase(LOC())
    return (contacts.data ?? []).filter((c) => !s || `${c.name} ${c.companyName ?? ''} ${c.district ?? ''}`.toLocaleLowerCase(LOC()).includes(s))
  }, [contacts.data, q])
  const pick = async (c) => { try { await openWith(c.userId); onClose() } catch (e) { toast(e.message, 'error') } }
  return (
    <Sheet open={open} onClose={onClose} title={isEngineer ? 'Çiftçiye yaz' : 'Mühendise yaz'}>
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-zinc-400" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="İsim, firma veya ilçe ara" aria-label="Kişi ara"
          className="h-12 w-full rounded-lg border border-zinc-300 pl-10 pr-3 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100" />
      </label>
      {contacts.loading ? <Spinner /> : (
        <ul className="mt-3 divide-y divide-zinc-100">
          {filtered.map((c) => (
            <li key={c.userId}>
              <button onClick={() => pick(c)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-zinc-50">
                <Avatar name={c.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{c.name}</span>
                  <span className="block truncate text-xs text-zinc-500">{[c.companyName, c.district].filter(Boolean).join(' · ') || (c.role === 'Engineer' ? 'Ziraat mühendisi' : 'Çiftçi')}</span>
                </span>
                {c.conversationId && <span className="text-xs text-zinc-400">Sohbet var</span>}
              </button>
            </li>
          ))}
          {filtered.length === 0 && <li className="py-6 text-center text-sm text-zinc-500">Kimse bulunamadı.</li>}
        </ul>
      )}
    </Sheet>
  )
}

function Thread({ id }) {
  const { user } = useAuth()
  const { socket, setActive, refreshUnread, permission, requestPermission } = useChat()
  const toast = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const conv = useLoad(() => chatApi.conversation(id), [id])
  const [msgs, setMsgs] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [error, setError] = useState(null)
  const [text, setText] = useState('')
  const [attach, setAttach] = useState(null)
  const [sharing, setSharing] = useState(false)
  const [sending, setSending] = useState(false)
  const [typing, setTyping] = useState(false)
  const scroller = useRef(null)
  const stick = useRef(true)
  const keepOffset = useRef(null)
  const typingTimer = useRef(null)
  const lastTypingSent = useRef(0)
  const [unreadMark, setUnreadMark] = useState(null) // { id, count }: açılışta okunmamış ilk mesaj
  const divider = useRef(null)
  const markRef = useRef(null)
  useEffect(() => { markRef.current = null; setUnreadMark(null) }, [id])

  const markRead = useCallback(() => {
    if (document.visibilityState !== 'visible') return
    chatApi.read(id).then(() => { refreshUnread(); window.dispatchEvent(new Event('sonai:chat-read')) }).catch(() => {})
  }, [id, refreshUnread])

  const load = useCallback(async () => {
    try {
      const list = await chatApi.messages(id)
      // Ayırıcı yalnızca açılıştaki okunmamışlara göre konur; yeniden yüklemeler (bağlantı tazelenmesi) onu silmez.
      const unread = list.filter((m) => m.senderId !== user.id && !m.readAt)
      if (unread.length && !markRef.current) markRef.current = { id: unread[0].id, count: unread.length }
      setUnreadMark(markRef.current)
      setMsgs(list); setHasMore(list.length >= 40); stick.current = !markRef.current || divider.current?.dataset.seen === '1'
      markRead()
    } catch (e) { setError(e) }
  }, [id, markRead, user.id])

  useEffect(() => { setActive(id); load(); return () => setActive(null) }, [id, load, setActive])

  // Paylaşım bağlantısı: /mesajlar/5?ek=Arazi:12
  useEffect(() => {
    const ek = params.get('ek')
    if (!ek) return
    const [type, rid] = ek.split(':')
    chatApi.shareables(id).then((s) => {
      const all = [...s.fields, ...s.prescriptions, ...s.analyses]
      const r = all.find((x) => x.type === type && x.id === +rid)
      if (r) setAttach(r)
    }).catch(() => {})
    setParams({}, { replace: true })
  }, [id, params, setParams])

  useEffect(() => {
    if (!socket) return
    const onMessage = (m) => {
      if (m.conversationId !== id) return
      setMsgs((prev) => (prev && !prev.some((x) => x.id === m.id) ? [...prev, m] : prev))
      if (m.senderId !== user.id) { setTyping(false); markRead() }
    }
    const onRead = (r) => {
      if (r.conversationId !== id) return
      setMsgs((prev) => prev?.map((m) => (m.senderId === user.id && !m.readAt ? { ...m, readAt: r.readAt } : m)))
    }
    const onTyping = (t) => {
      if (t.conversationId !== id) return
      setTyping(true); clearTimeout(typingTimer.current)
      typingTimer.current = setTimeout(() => setTyping(false), 4000)
    }
    // Bağlantı koptuktan sonra geri gelince kaçan mesajları yeniden çek.
    const onVisible = () => { if (document.visibilityState === 'visible') load() }
    socket.on('message', onMessage); socket.on('read', onRead); socket.on('typing', onTyping)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      socket.off('message', onMessage); socket.off('read', onRead); socket.off('typing', onTyping)
      document.removeEventListener('visibilitychange', onVisible); clearTimeout(typingTimer.current)
    }
  }, [socket, id, user.id, markRead, load])

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    if (keepOffset.current != null) { el.scrollTop = el.scrollHeight - keepOffset.current; keepOffset.current = null }
    else if (stick.current) el.scrollTop = el.scrollHeight
    else if (divider.current && !divider.current.dataset.seen) { divider.current.dataset.seen = '1'; el.scrollTop += divider.current.getBoundingClientRect().top - el.getBoundingClientRect().top - 12 }
  }, [msgs, typing])

  const onScroll = () => { const el = scroller.current; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }

  const older = async () => {
    if (!msgs?.length) return
    setLoadingOlder(true)
    try {
      const list = await chatApi.messages(id, msgs[0].id)
      keepOffset.current = scroller.current.scrollHeight - scroller.current.scrollTop
      setMsgs((prev) => [...list, ...prev]); setHasMore(list.length >= 40)
    } catch (e) { toast(e.message, 'error') } finally { setLoadingOlder(false) }
  }

  const send = async (e) => {
    e?.preventDefault()
    const body = text.trim()
    if ((!body && !attach) || sending) return
    if (body.length > 2000) { toast('Mesaj en fazla 2000 karakter olabilir.', 'error'); return }
    setSending(true)
    try {
      const m = await chatApi.send(id, { text: body || null, refType: attach?.type ?? null, refId: attach?.id ?? null })
      stick.current = true; markRef.current = null; setUnreadMark(null)
      setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]))
      setText(''); setAttach(null)
    } catch (x) { toast(x.message, 'error') } finally { setSending(false) }
  }

  const onType = (e) => {
    setText(e.target.value)
    if (socket && Date.now() - lastTypingSent.current > 2500) { lastTypingSent.current = Date.now(); socket.typing(id) }
  }

  const c = conv.data
  return (
    <section className="fixed inset-x-0 bottom-0 top-14 z-[1400] flex flex-col bg-white md:static md:z-auto md:min-h-0">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200 px-2 md:px-4">
        <button onClick={() => navigate('/mesajlar')} className="grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100 md:hidden" aria-label="Sohbetlere dön"><ArrowLeft className="size-5" /></button>
        {c && <Avatar name={c.otherName} className="size-9" />}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{c?.otherName ?? '…'}</p>
          <p className="truncate text-xs text-zinc-500">{typing ? <span className="text-forest-700">yazıyor…</span> : [c?.otherRole === 'Engineer' ? 'Ziraat mühendisi' : 'Çiftçi', c?.otherCompany, c?.otherDistrict].filter(Boolean).join(' · ')}</p>
        </div>
        {permission === 'default' && (
          <button onClick={requestPermission} className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-300 px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50" title="Uygulama arka plandayken yeni mesajlar için tarayıcı bildirimi">
            <Bell className="size-4" /><span className="hidden sm:inline">Bildirimleri aç</span>
          </button>
        )}
      </header>

      <div ref={scroller} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto bg-zinc-50 px-3 py-3 md:px-5" aria-live="polite">
        {error ? <ErrorBox error={error} /> : !msgs ? <Spinner /> : (
          <>
            {hasMore && <div className="mb-2 text-center"><Button size="sm" variant="ghost" loading={loadingOlder} onClick={older}>Daha eski mesajlar</Button></div>}
            {msgs.length === 0 && <p className="mt-10 text-center text-sm text-zinc-500">İlk mesajı siz yazın. Arazi, reçete veya teşhis de ekleyebilirsiniz.</p>}
            {msgs.map((m, i) => {
              const mine = m.senderId === user.id
              const newDay = i === 0 || dayKey(msgs[i - 1].createdAt) !== dayKey(m.createdAt)
              const grouped = !newDay && msgs[i - 1].senderId === m.senderId
              return (
                <div key={m.id}>
                  {unreadMark?.id === m.id && (
                    <div ref={divider} className="my-3 flex items-center gap-2 text-xs font-medium text-red-700" role="separator">
                      <span className="h-px flex-1 bg-red-200" />{unreadMark.count} okunmamış mesaj<span className="h-px flex-1 bg-red-200" />
                    </div>
                  )}
                  {newDay && <p className="my-3 text-center"><span className="rounded-full bg-white px-3 py-1 text-xs text-zinc-500 shadow-sm ring-1 ring-zinc-200">{dayLabel(m.createdAt)}</span></p>}
                  <div className={cx('flex', mine ? 'justify-end' : 'justify-start', grouped ? 'mt-0.5' : 'mt-2')}>
                    <div className={cx('max-w-[85%] rounded-2xl px-3 py-2 text-[15px] shadow-sm md:max-w-[70%]', mine ? 'rounded-br-md bg-forest-800 text-white' : 'rounded-bl-md bg-white text-zinc-900 ring-1 ring-zinc-200')}>
                      {m.ref && <RefCard r={m.ref} mine={mine} />}
                      {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                      <p className={cx('mt-0.5 flex items-center justify-end gap-1 text-[11px]', mine ? 'text-forest-100' : 'text-zinc-400')}>
                        {time(m.createdAt)}
                        {mine && (m.readAt
                          ? <CheckCheck className="size-3.5 text-sky-300" aria-label={`Okundu ${time(m.readAt)}`} />
                          : <Check className="size-3.5" aria-label="İletildi" />)}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
            {typing && <div className="mt-2 inline-flex gap-1 rounded-2xl rounded-bl-md bg-white px-3 py-3 ring-1 ring-zinc-200" aria-label="Yazıyor">{[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-zinc-400" style={{ animationDelay: `${d * 150}ms` }} />)}</div>}
          </>
        )}
      </div>

      <form onSubmit={send} className="shrink-0 border-t border-zinc-200 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {attach && (
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-forest-50 px-3 py-2 text-sm">
            {(() => { const I = REF[attach.type].icon; return <I className="size-4 shrink-0 text-forest-800" /> })()}
            <span className="min-w-0 flex-1 truncate"><b className="font-medium">{REF[attach.type].label}:</b> {attach.title}</span>
            <button type="button" onClick={() => setAttach(null)} className="rounded p-1 text-zinc-500 hover:bg-white" aria-label="Eki kaldır"><X className="size-4" /></button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <button type="button" onClick={() => setSharing(true)} className="grid size-11 shrink-0 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" aria-label="Arazi, reçete veya teşhis ekle"><Paperclip className="size-5" /></button>
          <textarea value={text} onChange={onType} rows={1} maxLength={2000} placeholder="Mesaj yazın" aria-label="Mesaj"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-zinc-300 px-3 py-2.5 text-[15px] [field-sizing:content] focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100" />
          <Button type="submit" className="size-11 !px-0" loading={sending} disabled={!text.trim() && !attach} aria-label="Gönder"><SendHorizontal className="size-5" /></Button>
        </div>
      </form>
      <ShareSheet open={sharing} id={id} onClose={() => setSharing(false)} onPick={(r) => { setAttach(r); setSharing(false) }} />
    </section>
  )
}

function RefCard({ r, mine }) {
  const R = REF[r.type]
  return (
    <Link to={R.to(r.id)} className={cx('mb-1 flex items-center gap-2 rounded-xl px-2.5 py-2', mine ? 'bg-forest-900/60 hover:bg-forest-900' : 'bg-zinc-50 ring-1 ring-zinc-200 hover:bg-zinc-100')}>
      <R.icon className={cx('size-5 shrink-0', mine ? 'text-forest-100' : 'text-forest-700')} />
      <span className="min-w-0">
        <span className={cx('block text-[11px] font-medium uppercase tracking-wide', mine ? 'text-forest-100' : 'text-zinc-500')}>{R.label}</span>
        <span className="block truncate text-sm font-medium">{r.title}</span>
        {r.subtitle && <span className={cx('block truncate text-xs', mine ? 'text-forest-100' : 'text-zinc-500')}>{r.subtitle}</span>}
      </span>
    </Link>
  )
}

function ShareSheet({ open, id, onClose, onPick }) {
  const data = useLoad(() => (open ? chatApi.shareables(id) : Promise.resolve(null)), [open, id])
  const [tab, setTab] = useState('fields')
  const items = data.data?.[tab] ?? []
  return (
    <Sheet open={open} onClose={onClose} title="Mesaja ekle">
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'fields', label: `Araziler${data.data ? ` (${data.data.fields.length})` : ''}` },
        { value: 'prescriptions', label: `Reçeteler${data.data ? ` (${data.data.prescriptions.length})` : ''}` },
        { value: 'analyses', label: `Teşhisler${data.data ? ` (${data.data.analyses.length})` : ''}` },
      ]} />
      {data.loading ? <Spinner /> : (
        <ul className="mt-3 space-y-1">
          {items.map((r) => {
            const I = REF[r.type].icon
            return (
              <li key={`${r.type}${r.id}`}>
                <button onClick={() => onPick(r)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-zinc-50">
                  <I className="size-5 shrink-0 text-forest-700" />
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{r.title}</span><span className="block truncate text-xs text-zinc-500">{r.subtitle}</span></span>
                </button>
              </li>
            )
          })}
          {items.length === 0 && <li className="py-6 text-center text-sm text-zinc-500">Bu sohbetteki çiftçiye ait kayıt yok.</li>}
        </ul>
      )}
    </Sheet>
  )
}
