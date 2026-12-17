// Okunmamış mesaj sayısı (alt menüdeki rozet). Uygulama öndeyken 30 sn'de bir sorulur.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { chatApi } from '../api/services'
import { useAuth } from './AuthContext'

const Ctx = createContext({ unread: 0, refresh: () => {} })

export function ChatProvider({ children }) {
  const { user } = useAuth()
  const [unread, setUnread] = useState(0)
  const refresh = useCallback(() => { if (user) chatApi.unread().then((n) => setUnread(n ?? 0)).catch(() => {}) }, [user])
  useEffect(() => {
    if (!user) { setUnread(0); return undefined }
    refresh()
    const t = setInterval(() => { if (AppState.currentState === 'active') refresh() }, 30000)
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh())
    return () => { clearInterval(t); sub.remove() }
  }, [user, refresh])
  return <Ctx.Provider value={{ unread, refresh }}>{children}</Ctx.Provider>
}
export const useChat = () => useContext(Ctx)
