import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { chatApi } from '../api/services'
import { createChatSocket } from '../lib/chatSocket'
import { useToast } from '../components/ui'

const ChatContext = createContext(null)

/** Oturum boyunca tek canlı bağlantı; okunmamış mesaj sayısı ve olay aboneliği sağlar. */
export function ChatProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [socket, setSocket] = useState(null)
  const [state, setState] = useState('connecting')
  const [unread, setUnread] = useState(0)
  const active = useRef(null) // açık sohbetin id'si
  const path = useRef(pathname)
  path.current = pathname

  const refreshUnread = useCallback(() => chatApi.unread().then(setUnread).catch(() => {}), [])

  useEffect(() => {
    if (!user) return
    const s = createChatSocket(user.id)
    s.onState((st) => { setState(st); if (st === 'connected') refreshUnread() })
    const onMessage = (m) => {
      if (m.senderId === user.id) return
      if (active.current === m.conversationId && document.visibilityState === 'visible') return
      setUnread((n) => n + 1)
      if (!path.current.startsWith('/mesajlar')) toast(`Yeni mesaj: ${m.text ?? m.ref?.title ?? ''}`.slice(0, 90))
    }
    const onRead = () => refreshUnread()
    s.on('message', onMessage)
    s.on('read', onRead)
    setSocket(s)
    s.start()
    refreshUnread()
    return () => { s.off('message', onMessage); s.off('read', onRead); s.stop(); setSocket(null) }
  }, [user, refreshUnread, toast])

  const value = { socket, state, unread, refreshUnread, setActive: (id) => (active.current = id), openWith: async (userId, attach) => {
    const c = await chatApi.open(userId)
    navigate(`/mesajlar/${c.id}${attach ? `?ek=${attach.type}:${attach.id}` : ''}`)
  } }
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useChat = () => useContext(ChatContext)
