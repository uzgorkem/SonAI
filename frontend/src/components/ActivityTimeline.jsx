import { ACTIVITY, fmtDate } from '../constants'
import { fileUrl } from '../api/client'
import { Empty } from './ui'
import { ListChecks } from 'lucide-react'

/** Modül 2: Kronolojik uygulama zaman çizelgesi. */
export default function ActivityTimeline({ items }) {
  if (!items?.length) return <Empty icon={ListChecks} title="Henüz uygulama kaydı yok" />
  return (
    <ol className="relative ml-3 border-l-4 border-stone-300">
      {items.map((a) => {
        const t = ACTIVITY[a.type] ?? ACTIVITY.Diger
        return (
          <li key={a.id} className="mb-5 ml-5">
            <span className="absolute -left-[13px] mt-1.5 size-5 rounded-full border-4 border-cream" style={{ background: t.color }} />
            <p className="text-sm font-semibold text-stone-600">{fmtDate(a.date)}</p>
            <div className="mt-1 rounded-2xl border border-stone-300 bg-white p-3">
              <p className="text-lg font-bold" style={{ color: t.color }}>{t.label}</p>
              {(a.product || a.dose) && <p className="font-medium">{[a.product, a.dose].filter(Boolean).join(' · ')}</p>}
              {a.note && <p className="text-stone-700">{a.note}</p>}
              {a.photoUrl && <img src={fileUrl(a.photoUrl)} alt="" className="mt-2 h-32 rounded-xl object-cover" />}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
