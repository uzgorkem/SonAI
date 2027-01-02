import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Loader2, X } from 'lucide-react'

export const cx = (...c) => c.filter(Boolean).join(' ')

export function Button({ variant = 'primary', size = 'md', className, loading, children, ...p }) {
  const v = {
    primary: 'bg-forest-800 text-white hover:bg-forest-900',
    amber: 'bg-forest-800 text-white hover:bg-forest-900',
    outline: 'bg-white text-zinc-900 border border-zinc-300 hover:bg-zinc-50',
    ghost: 'bg-transparent text-zinc-700 hover:bg-zinc-100',
    danger: 'bg-red-700 text-white hover:bg-red-800',
  }[variant]
  const s = { sm: 'h-10 px-3 text-sm', md: 'h-12 px-4', lg: 'h-12 px-5' }[size]
  return (
    <button className={cx('inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:opacity-40', v, s, className)}
      disabled={loading || p.disabled} {...p}>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
}

export const Card = ({ className, children, ...p }) => (
  <div className={cx('rounded-xl border border-zinc-200 bg-white p-4', className)} {...p}>{children}</div>
)

export const Label = ({ children, hint }) => (
  <span className="mb-1.5 block text-sm font-medium text-zinc-700">{children}{hint && <span className="ml-1 font-normal text-zinc-500">{hint}</span>}</span>
)

const inputCls = 'w-full h-12 rounded-lg border border-zinc-300 bg-white px-3 text-base text-ink placeholder:text-zinc-400 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100'
export const Input = ({ label, hint, className, ...p }) => (
  <label className={cx('block', className)}>{label && <Label hint={hint}>{label}</Label>}<input className={inputCls} {...p} /></label>
)
export const Select = ({ label, hint, className, children, ...p }) => (
  <label className={cx('block', className)}>{label && <Label hint={hint}>{label}</Label>}<select className={inputCls} {...p}>{children}</select></label>
)
export const Textarea = ({ label, hint, className, ...p }) => (
  <label className={cx('block', className)}>{label && <Label hint={hint}>{label}</Label>}<textarea className={cx(inputCls, 'h-auto py-2.5')} rows={3} {...p} /></label>
)

export const Badge = ({ className, children }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700', className)}>{children}</span>
)

export const Spinner = ({ label = 'Yükleniyor…' }) => (
  <div className="flex items-center justify-center gap-2 py-10 text-sm text-zinc-500"><Loader2 className="size-5 animate-spin" />{label}</div>
)

export const Empty = ({ icon: Icon, title, children }) => (
  <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center">
    {Icon && <Icon className="mx-auto mb-2 size-6 text-zinc-400" />}
    <p className="font-medium text-zinc-800">{title}</p>
    {children && <div className="mt-1 text-sm text-zinc-500">{children}</div>}
  </div>
)

export const PageTitle = ({ title, sub, action }) => (
  <div className="mb-4 flex items-end justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-xl font-semibold tracking-tight text-zinc-900 md:text-2xl">{title}</h1>
      {sub && <p className="mt-0.5 text-sm text-zinc-500">{sub}</p>}
    </div>
    {action}
  </div>
)

export const SectionTitle = ({ children, action }) => (
  <div className="mb-2 mt-6 flex items-center justify-between first:mt-0">
    <h2 className="text-sm font-semibold text-zinc-500">{children}</h2>{action}
  </div>
)

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-4 flex overflow-x-auto border-b border-zinc-200">
      {tabs.map((t) => (
        <button key={t.value} onClick={() => onChange(t.value)}
          className={cx('-mb-px h-11 flex-1 shrink-0 whitespace-nowrap border-b-2 px-3 text-sm font-medium transition-colors md:flex-none',
            value === t.value ? 'border-forest-800 text-zinc-900' : 'border-transparent text-zinc-500 hover:text-zinc-800')}>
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
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-zinc-900/40 sm:items-center" onClick={onClose}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-lg sm:rounded-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="-mr-2 rounded-lg p-2 text-zinc-500 hover:bg-zinc-100" aria-label="Kapat"><X className="size-5" /></button>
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
    setTimeout(() => setToast(null), 3000)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <div className={cx('fixed inset-x-4 bottom-20 z-[3000] mx-auto max-w-sm rounded-lg px-4 py-3 text-center text-sm font-medium text-white md:bottom-6',
          toast.type === 'error' ? 'bg-red-700' : 'bg-zinc-900')}>{toast.msg}</div>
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

export const ErrorBox = ({ error }) => error ? <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error.message}</div> : null
