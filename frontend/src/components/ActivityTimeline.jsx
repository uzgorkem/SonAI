import { ACTIVITY, fmtDate } from '../constants'
import { fileUrl } from '../api/client'
import { Empty } from './ui'
import { ListChecks } from 'lucide-react'

/** Modül 2: Kronolojik uygulama zaman çizelgesi. */
export default function ActivityTimeline({ items }) {
  if (!items?.length) return <Empty icon={ListChecks} title="Henüz uygulama kaydı yok" />
  return (
    <ol className="relative ml-1.5 border-l border-zinc-200">
      {items.map((a) => {
        const t = ACTIVITY[a.type] ?? ACTIVITY.Diger
        return (
          <li key={a.id} className="mb-4 ml-5">
            <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-forest-700 ring-4 ring-cream" />
            <p className="text-xs text-zinc-500">{fmtDate(a.date)}</p>
            <div className="mt-1 rounded-xl border border-zinc-200 bg-white p-3">
              <p className="font-medium">{t.label}</p>
              {(a.product || a.dose) && <p className="text-sm text-zinc-700">{[a.product, a.dose].filter(Boolean).join(' · ')}</p>}
              {a.note && <p className="text-sm text-zinc-500">{a.note}</p>}
              {a.photoUrl && <img src={fileUrl(a.photoUrl)} alt="" className="mt-2 h-32 rounded-xl object-cover" />}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
