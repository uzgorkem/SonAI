import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import { DEMO } from './api/client'
import { getLang, onLangChange } from './i18n/core'

// Önizleme (tek dosya) sürümünde adres çubuğu yerine hash ile yönlendirme.
const Router = DEMO ? HashRouter : BrowserRouter
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

/** Dil değişince uygulama yeniden çizilir (bulunulan sayfa korunur). */
function Root() {
  const [lang, setLang] = useState(getLang())
  useEffect(() => onLangChange(setLang), [])
  return (
    <Router>
      <AuthProvider>
        <App key={lang} />
      </AuthProvider>
    </Router>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
