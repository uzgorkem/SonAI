import { AlertTriangle, Info, OctagonAlert, X } from 'lucide-react'
import { fmtDate } from '../constants'
import { cx } from './ui'

const STYLE = {
  Bilgi: { icon: Info, cls: 'text-zinc-500', label: 'Bilgi' },
  Uyari: { icon: AlertTriangle, cls: 'text-amber-600', label: 'Uyarı' },
  Kritik: { icon: OctagonAlert, cls: 'text-red-600', label: 'Kritik' },
}

/** Mühendis uyarıları: sade liste, önem yalnızca simge rengiyle belirtilir. */
export default function AlertList({ alerts, onDelete }) {
  return (
    <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
      {alerts.map((a) => {
        const s = STYLE[a.severity]
        return (
          <li key={a.id} className="flex gap-3 p-4">
            <s.icon className={cx('mt-0.5 size-5 shrink-0', s.cls)} />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-zinc-900">{a.title}</p>
              <p className="mt-0.5 text-sm text-zinc-600">{a.message}</p>
              <p className="mt-1.5 text-xs text-zinc-500">
                {s.label} · {a.crop || 'Tüm ürünler'} · {a.district || 'Tüm bölgeler'} · {fmtDate(a.validUntil)} tarihine kadar
              </p>
            </div>
            {onDelete && <button onClick={() => onDelete(a)} className="-mr-1 grid size-9 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700" aria-label="Uyarıyı kaldır"><X className="size-4" /></button>}
          </li>
        )
      })}
    </ul>
  )
}
