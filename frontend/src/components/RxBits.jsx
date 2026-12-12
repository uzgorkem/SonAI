import { AlertTriangle, CircleAlert, Info } from 'lucide-react'
import { ISSUE, RX_STATUS } from '../constants'
import { cx } from './ui'

export const StatusBadge = ({ status }) => {
  const s = RX_STATUS[status] ?? { label: status, cls: 'bg-zinc-100' }
  return <span className={cx('inline-flex h-6 items-center rounded-md px-2 text-xs font-medium', s.cls)}>{s.label}</span>
}

const ICON = { Hata: CircleAlert, Uyari: AlertTriangle, Bilgi: Info }

/** Otomatik kontrol sonuçları: ruhsat, doz, stok, rotasyon, GPS, hava. */
export function IssueList({ issues, compact }) {
  if (!issues?.length) return null
  const order = { Hata: 0, Uyari: 1, Bilgi: 2 }
  return (
    <ul className="space-y-1.5">
      {[...issues].sort((a, b) => order[a.level] - order[b.level]).map((i, k) => {
        const Icon = ICON[i.level]
        return (
          <li key={k} className={cx('flex gap-2 rounded-lg border px-3 text-sm', compact ? 'py-1.5' : 'py-2', ISSUE[i.level].cls)}>
            <Icon className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">{ISSUE[i.level].label}:</span> {i.message}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** Uygulama kaydının küçük işaretleri (liste satırı için). */
export function FlagDots({ flags }) {
  const n = (l) => flags?.filter((f) => f.level === l).length ?? 0
  return (
    <span className="inline-flex items-center gap-2 text-xs text-zinc-500">
      {n('Hata') > 0 && <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-red-600" />{n('Hata')}</span>}
      {n('Uyari') > 0 && <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-amber-500" />{n('Uyari')}</span>}
      {!n('Hata') && !n('Uyari') && <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-forest-700" />Sorunsuz</span>}
    </span>
  )
}

export const DemoDataNote = () => (
  <p className="text-xs text-zinc-500">Ruhsat, doz ve hasat bekleme (PHI) değerleri örnek veridir; Tarım ve Orman Bakanlığı BKÜ kayıtlarından alınmamıştır.</p>
)
