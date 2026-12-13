import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MessageCircle, X } from 'lucide-react'
import { useAuth } from './AuthContext'
import { chatApi, followsApi } from '../api/services'
import { createChatSocket } from '../lib/chatSocket'

const ChatContext = createContext(null)
const canNotify = () => typeof window !== 'undefined' && 'Notification' in window
const BASE_TITLE = typeof document !== 'undefined' ? document.title : 'Hero Bahçem'

/** Oturum boyunca tek canlı bağlantı. Okunmamış sayısı, yeni mesaj bildirimi (uygulama içi kart,
 * tarayıcı bildirimi, sekme başlığı) ve olay aboneliği sağlar. */
export function ChatProvider({ children }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [socket, setSocket] = useState(null)
  const [state, setState] = useState('connecting')
  const [unread, setUnread] = useState(0)
  const [followPending, setFollowPending] = useState(0)
  const [followVersion, setFollowVersion] = useState(0)
  const [notices, setNotices] = useState([])
  const [permission, setPermission] = useState(canNotify() ? Notification.permission : 'unsupported')
  const active = useRef(null) // açık sohbetin id'si
  const path = useRef(pathname)
  path.current = pathname

  const refreshUnread = useCallback(() => chatApi.unread().then(setUnread).catch(() => {}), [])
  const refreshFollows = useCallback(() => followsApi.pendingCount().then(setFollowPending).catch(() => {}), [])
  const dismiss = useCallback((key) => setNotices((n) => n.filter((x) => x.key !== key)), [])

  // Sekme başlığında okunmamış sayısı: "(3) Hero Bahçem"
  useEffect(() => { document.title = unread > 0 ? `(${unread > 99 ? '99+' : unread}) ${BASE_TITLE}` : BASE_TITLE }, [unread])
  useEffect(() => () => { document.title = BASE_TITLE }, [])

  useEffect(() => {
    if (!user) return
    const s = createChatSocket(user.id)
    s.onState((st) => { setState(st); if (st === 'connected') refreshUnread() })
    const onMessage = async (m) => {
      if (m.senderId === user.id) return
      const viewing = active.current === m.conversationId && document.visibilityState === 'visible'
      if (viewing) return
      setUnread((n) => n + 1)
      // Gönderenin adı sohbet listesinden alınır.
      let name = 'Yeni mesaj'
      try { name = (await chatApi.conversations()).find((c) => c.id === m.conversationId)?.otherName ?? name } catch { /* yok */ }
      const body = m.text ?? (m.ref ? `${{ Arazi: 'Arazi', Recete: 'Reçete', Teshis: 'Teşhis' }[m.ref.type]}: ${m.ref.title}` : '')
      const key = `${m.id}`
      if (active.current !== m.conversationId) {
        setNotices((n) => [...n.filter((x) => x.conversationId !== m.conversationId), { key, conversationId: m.conversationId, name, body }].slice(-3))
        setTimeout(() => dismiss(key), 7000)
      }
      if (document.visibilityState !== 'visible' && canNotify() && Notification.permission === 'granted') {
        try {
          const n = new Notification(name, { body: body.slice(0, 140), tag: `sonai-chat-${m.conversationId}`, renotify: true })
          n.onclick = () => { window.focus(); navigate(`/mesajlar/${m.conversationId}`); n.close() }
        } catch { /* bazı mobil tarayıcılar yalnızca service worker ile bildirime izin verir */ }
      }
    }
    const onRead = () => refreshUnread()
    // Takip olayları: istek (mühendise), onay/ret (çiftçiye), kaldırma.
    const onFollow = (e) => {
      refreshFollows(); setFollowVersion((v) => v + 1)
      const text = { request: `${e.farmerName} sizi takip etmek istiyor.`, approved: `${e.engineerName} takip isteğinizi onayladı.`, rejected: `${e.engineerName} takip isteğinizi reddetti.` }[e.type]
      if (!text) return
      const key = `f${e.id}${e.type}`
      setNotices((n) => [...n, { key, name: e.type === 'request' ? 'Yeni takip isteği' : 'Takip', body: text, to: user.role === 'Engineer' ? '/ciftcilerim' : '/muhendisler', action: e.type === 'request' ? 'İncele' : 'Görüntüle' }].slice(-3))
      setTimeout(() => dismiss(key), 7000)
      if (document.visibilityState !== 'visible' && canNotify() && Notification.permission === 'granted') { try { new Notification('Hero Bahçem', { body: text, tag: key }) } catch { /* yok */ } }
    }
    s.on('message', onMessage)
    s.on('read', onRead)
    s.on('follow', onFollow)
    setSocket(s)
    s.start()
    refreshUnread(); refreshFollows()
    return () => { s.off('message', onMessage); s.off('read', onRead); s.off('follow', onFollow); s.stop(); setSocket(null) }
  }, [user, refreshUnread, refreshFollows, navigate, dismiss])

  const requestPermission = useCallback(async () => {
    if (!canNotify()) return 'unsupported'
    const p = await Notification.requestPermission()
    setPermission(p)
    return p
  }, [])

  // Kararlı olmalı: sohbet ekranı bunu effect bağımlılığı olarak kullanır (her render'da yeni fonksiyon sonsuz yeniden yüklemeye yol açıyordu).
  const setActive = useCallback((id) => {
    active.current = id
    if (id) setNotices((n) => (n.some((x) => x.conversationId === id) ? n.filter((x) => x.conversationId !== id) : n))
  }, [])

  const value = {
    socket, state, unread, refreshUnread, permission, requestPermission, followPending, refreshFollows, followVersion,
    setActive,
    openWith: async (userId, attach) => {
      const c = await chatApi.open(userId)
      navigate(`/mesajlar/${c.id}${attach ? `?ek=${attach.type}:${attach.id}` : ''}`)
    },
  }
  return (
    <ChatContext.Provider value={value}>
      {children}
      {notices.length > 0 && (
        <div className="pointer-events-none fixed inset-x-3 top-16 z-[2500] flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:top-6 md:items-end" aria-live="polite">
          {notices.map((n) => (
            <div key={n.key} role="status" className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-white p-3 shadow-lg ring-1 ring-zinc-200">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest-800 text-white"><MessageCircle className="size-[18px]" /></span>
              <button className="min-w-0 flex-1 text-left" onClick={() => { dismiss(n.key); navigate(n.to ?? `/mesajlar/${n.conversationId}`) }}>
                <span className="block truncate text-sm font-semibold">{n.name}</span>
                <span className="line-clamp-2 text-sm text-zinc-600">{n.body}</span>
                <span className="mt-0.5 block text-xs font-medium text-forest-700">{n.action ?? 'Yanıtla'}</span>
              </button>
              <button onClick={() => dismiss(n.key)} className="-m-1 rounded p-1 text-zinc-400 hover:bg-zinc-100" aria-label="Bildirimi kapat"><X className="size-4" /></button>
            </div>
          ))}
        </div>
      )}
    </ChatContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useChat = () => useContext(ChatContext)
