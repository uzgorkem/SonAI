import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi, usersApi } from '../api/services'
import { I18N_ENABLED, getLang, setLang } from '../i18n/core'
import { tokenStore } from '../api/client'

const AuthContext = createContext(null)
const USER_KEY = 'sonai.user'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw && tokenStore.get() ? JSON.parse(raw) : null
    } catch { return null }
  })

  const apply = (res) => {
    tokenStore.set(res.token)
    try { localStorage.setItem(USER_KEY, JSON.stringify(res.user)) } catch { /* yok */ }
    setUser(res.user)
    // Dil: bu cihazda seçilmişse hesaba kaydedilir, seçilmemişse hesabın dili uygulanır.
    if (I18N_ENABLED) {
    let chosen = null
    try { chosen = localStorage.getItem('sonai.lang') } catch { /* yok */ }
    if (chosen) { if (chosen !== res.user.language) usersApi.setLanguage(chosen).catch(() => {}) }
    else if (res.user.language && res.user.language !== getLang()) setLang(res.user.language)
    }
    return res.user
  }

  const logout = useCallback(() => { tokenStore.set(null); try { localStorage.removeItem(USER_KEY) } catch { /* yok */ } setUser(null) }, [])
  const demoLogin = async (role, userId) => apply(await authApi.demoLogin(role, userId))
  const login = async (identifier, password) => apply(await authApi.login(identifier, password))
  const register = async (formData) => apply(await authApi.register(formData))
  /** Sunucudan dönen güncel kullanıcı bilgisini (ör. ÇKS beyanı) oturuma yazar. */
  const updateUser = useCallback((u) => { try { localStorage.setItem(USER_KEY, JSON.stringify(u)) } catch { /* yok */ } setUser(u) }, [])
  const switchRole = () => demoLogin(user?.role === 'Farmer' ? 'Engineer' : 'Farmer')

  useEffect(() => {
    window.addEventListener('sonai:logout', logout)
    return () => window.removeEventListener('sonai:logout', logout)
  }, [logout])

  return (
    <AuthContext.Provider value={{ user, isEngineer: user?.role === 'Engineer', isAdmin: user?.role === 'Admin', demoLogin, login, register, logout, switchRole, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
