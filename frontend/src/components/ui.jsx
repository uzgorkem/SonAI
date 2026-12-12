import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Loader2, X } from 'lucide-react'

export const cx = (...c) => c.filter(Boolean).join(' ')

export function Button({ variant = 'primary', size = 'md', className, loading, children, ...p }) {
  const v = {
    primary: 'bg-forest-800 text-white hover:bg-forest-900 active:bg-forest-900',
    amber: 'bg-soil-500 text-white hover:bg-soil-600',
    outline: 'bg-white text-forest-800 border-2 border-forest-800 hover:bg-forest-50',
    ghost: 'bg-transparent text-forest-800 hover:bg-forest-50',
    danger: 'bg-red-700 text-white hover:bg-red-800',
  }[variant]
  const s = { sm: 'min-h-10 px-3 text-sm', md: 'min-h-12 px-4', lg: 'min-h-14 px-5 text-lg' }[size]
  return (
    <button className={cx('inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition disabled:opacity-50', v, s, className)}
      disabled={loading || p.disabled} {...p}>
      {loading && <Loader2 className="size-5 animate-spin" />}
      {children}
    </button>
  )
}

export const Card = ({ className, children, ...p }) => (
  <div className={cx('rounded-2xl border border-stone-300 bg-white p-4 shadow-sm', className)} {...p}>{children}</div>
)

export const Label = ({ children, hint }) => (
  <span className="mb-1 block text-[15px] font-semibold text-ink">{children}{hint && <span className="ml-1 font-normal text-stone-600">{hint}</span>}</span>
)

const inputCls = 'w-full min-h-12 rounded-xl border-2 border-stone-400 bg-white px-3 text-[17px] text-ink focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-100'
export const Input = ({ label, hint, className, ...p }) => (
  <label className={cx('block', className)}>{label && <Label hint={hint}>{label}</Label>}<input className={inputCls} {...p} /></label>
)
export const Select = ({ label, hint, className, children, ...p }) => (
  <label className={cx('block', className)}>{label && <Label hint={hint}>{label}</Label>}<select className={inputCls} {...p}>{children}</select></label>
)
export const Textarea = ({ label, hint, className, ...p }) => (
  <label className={cx('block', className)}>{label && <Label hint={hint}>{label}</Label>}<textarea className={cx(inputCls, 'py-2')} rows={3} {...p} /></label>
)

export const Badge = ({ className, children }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold', className)}>{children}</span>
)

export const Spinner = ({ label = 'Yükleniyor…' }) => (
  <div className="flex items-center justify-center gap-2 py-10 text-stone-700"><Loader2 className="size-6 animate-spin" />{label}</div>
)

export const Empty = ({ icon: Icon, title, children }) => (
  <div className="rounded-2xl border-2 border-dashed border-stone-300 bg-white/60 p-6 text-center">
    {Icon && <Icon className="mx-auto mb-2 size-9 text-stone-500" />}
    <p className="font-semibold">{title}</p>
    {children && <div className="mt-1 text-stone-700">{children}</div>}
  </div>
)

export const PageTitle = ({ icon: Icon, title, sub, action }) => (
  <div className="mb-4 flex items-start justify-between gap-3">
    <div>
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-forest-900">{Icon && <Icon className="size-7" />}{title}</h1>
      {sub && <p className="mt-0.5 text-stone-700">{sub}</p>}
    </div>
    {action}
  </div>
)

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-4 grid gap-1 rounded-2xl bg-stone-200 p-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
      {tabs.map((t) => (
        <button key={t.value} onClick={() => onChange(t.value)}
          className={cx('min-h-12 rounded-xl px-2 font-semibold transition', value === t.value ? 'bg-white text-forest-900 shadow' : 'text-stone-700')}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

/** Mobilde alttan açılan, masaüstünde ortalanan pencere. */
export function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-cream p-5 sm:max-w-lg sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-forest-900">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-stone-200" aria-label="Kapat"><X className="size-6" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const show = useCallback((msg, type = 'ok') => {
    setToast({ msg, type, id: Date.now() })
    setTimeout(() => setToast(null), 3500)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <div className={cx('fixed inset-x-4 bottom-24 z-[3000] mx-auto max-w-md rounded-xl px-4 py-3 text-center font-semibold text-white shadow-lg',
          toast.type === 'error' ? 'bg-red-700' : 'bg-forest-900')}>{toast.msg}</div>
      )}
    </ToastCtx.Provider>
  )
}
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastCtx)

/** Basit veri çekme kancası. */
// eslint-disable-next-line react-refresh/only-export-components
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true }))
    return fn().then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => setState({ data: null, loading: false, error }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { load() }, [load])
  return { ...state, reload: load }
}

export const ErrorBox = ({ error }) => error ? <div className="rounded-xl border-2 border-red-700 bg-red-50 p-3 font-semibold text-red-900">{error.message}</div> : null
