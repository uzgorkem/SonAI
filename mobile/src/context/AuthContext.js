// Oturum: giriş, kayıt, demo girişi, çıkış. Kullanıcı bilgisi telefonda saklanır; uygulama kapanıp açılınca oturum sürer.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi } from '../api/services'
import { getConfig, initClient, onUnauthorized, setConfig, setToken } from '../api/client'
import { kv } from '../lib/store'

const Ctx = createContext(null)
const USER_KEY = 'sonai.user'

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState(null)
  const [config, setCfg] = useState(getConfig())

  useEffect(() => {
    (async () => {
      try {
        await initClient()
        setCfg(getConfig())
        const u = await kv.get(USER_KEY)
        if (u) setUser(u)
      } finally { setReady(true) }
    })()
  }, [])

  const apply = async (res) => {
    await setToken(res.token)
    await kv.set(USER_KEY, res.user)
    setUser(res.user)
    return res.user
  }
  const logout = useCallback(async () => { await setToken(null); await kv.set(USER_KEY, null); setUser(null) }, [])
  useEffect(() => onUnauthorized(() => { logout() }), [logout])

  const value = {
    ready, user, config,
    isEngineer: user?.role === 'Engineer',
    login: async (identifier, password) => apply(await authApi.login(identifier, password)),
    demoLogin: async (role) => apply(await authApi.demoLogin(role)),
    register: async (dto) => apply(await authApi.register(dto)),
    logout,
    /** Sunucu adresi veya çalışma biçimi değişince oturum kapanır (jeton başka sunucuya aittir). */
    changeConfig: async (cfg) => { await logout(); await setConfig(cfg); setCfg(getConfig()) },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
