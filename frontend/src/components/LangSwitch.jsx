import { Languages } from 'lucide-react'
import { I18N_ENABLED, LANGS, getLang, setLang } from '../i18n/core'
import { usersApi } from '../api/services'
import { tokenStore } from '../api/client'
import { cx } from './ui'

/** Dil seçici (TR / EN / DE). Oturum açıksa seçim hesaba da kaydedilir. */
export default function LangSwitch({ compact = false, className }) {
  const cur = getLang()
  if (!I18N_ENABLED) return null
  const change = (code) => {
    if (code === cur) return
    if (tokenStore.get()) usersApi.setLanguage(code).catch(() => {})
    setLang(code)
  }
  if (compact) {
    return (
      <label className={cx('relative grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100', className)} title="Dil">
        <span className="text-xs font-semibold">{LANGS.find((l) => l.code === cur).short}</span>
        <select value={cur} onChange={(e) => change(e.target.value)} aria-label="Dil" className="absolute inset-0 cursor-pointer opacity-0" data-notr>
          {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
      </label>
    )
  }
  return (
    <div className={cx('flex items-center gap-1', className)} role="radiogroup" aria-label="Dil">
      <Languages className="mr-1 size-4 text-zinc-500" />
      {LANGS.map((l) => (
        <button key={l.code} type="button" role="radio" aria-checked={cur === l.code} onClick={() => change(l.code)} title={l.label} data-notr
          className={cx('h-8 rounded-lg px-2 text-xs font-semibold', cur === l.code ? 'bg-forest-50 text-forest-800' : 'text-zinc-500 hover:bg-zinc-100')}>
          {l.short}
        </button>
      ))}
    </div>
  )
}
