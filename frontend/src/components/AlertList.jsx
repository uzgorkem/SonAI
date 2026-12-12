import { AlertTriangle, Info, Siren, Trash2 } from 'lucide-react'
import { SEVERITY, fmtDate } from '../constants'
import { cx } from './ui'

const ICON = { Bilgi: Info, Uyari: AlertTriangle, Kritik: Siren }

export default function AlertList({ alerts, onDelete }) {
  return (
    <div className="space-y-3">
      {alerts.map((a) => {
        const Icon = ICON[a.severity]
        return (
          <div key={a.id} className={cx('rounded-2xl border-l-8 border p-4', SEVERITY[a.severity].cls)}>
            <div className="flex items-start gap-3">
              <Icon className="mt-0.5 size-6 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold leading-tight">{a.title}</p>
                <p className="mt-1">{a.message}</p>
                <p className="mt-2 text-sm font-medium opacity-80">
                  {a.crop ? `${a.crop}` : 'Tüm ürünler'} · {a.district || 'Tüm bölgeler'} · {fmtDate(a.validUntil)} tarihine kadar · {a.createdByName}
                </p>
              </div>
              {onDelete && <button onClick={() => onDelete(a)} className="rounded-lg p-2 hover:bg-black/5" aria-label="Uyarıyı kaldır"><Trash2 className="size-5" /></button>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
