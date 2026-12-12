import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi } from '../api/services'
import { tokenStore } from '../api/client'

const AuthContext = createContext(null)
const USER_KEY = 'sonai.user'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY)
    return raw && tokenStore.get() ? JSON.parse(raw) : null
  })

  const apply = (res) => {
    tokenStore.set(res.token)
    localStorage.setItem(USER_KEY, JSON.stringify(res.user))
    setUser(res.user)
    return res.user
  }

  const logout = useCallback(() => { tokenStore.set(null); localStorage.removeItem(USER_KEY); setUser(null) }, [])
  const demoLogin = async (role, userId) => apply(await authApi.demoLogin(role, userId))
  const login = async (email, password) => apply(await authApi.login(email, password))
  const switchRole = () => demoLogin(user?.role === 'Engineer' ? 'Farmer' : 'Engineer')

  useEffect(() => {
    window.addEventListener('sonai:logout', logout)
    return () => window.removeEventListener('sonai:logout', logout)
  }, [logout])

  return (
    <AuthContext.Provider value={{ user, isEngineer: user?.role === 'Engineer', demoLogin, login, logout, switchRole }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
