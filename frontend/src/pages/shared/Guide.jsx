import { useState } from 'react'
import { BookOpen, Bug, CalendarClock, Leaf, ShieldCheck } from 'lucide-react'
import { guideApi } from '../../api/services'
import { CROPS } from '../../constants'
import { Badge, Card, Empty, PageTitle, Spinner, cx, useLoad } from '../../components/ui'

/** Modül 4: Ürün bazlı hastalık ve zararlı rehberi. */
export default function Guide() {
  const [crop, setCrop] = useState('')
  const list = useLoad(() => guideApi.list(crop), [crop])
  return (
    <div>
      <PageTitle icon={BookOpen} title="Hastalık ve zararlı rehberi" />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {['', ...CROPS].map((c) => (
          <button key={c} onClick={() => setCrop(c)}
            className={cx('h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium', crop === c ? 'border-forest-800 bg-forest-800 text-white' : 'border-zinc-300 bg-white text-zinc-700')}>
            {c || 'Tümü'}
          </button>
        ))}
      </div>
      {list.loading ? <Spinner /> : list.data?.length === 0 ? <Empty title="Bu ürün için kayıt yok" /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.data.map((g) => (
            <Card key={g.id} className="space-y-2">
              <div className="flex items-center gap-2">
                {g.kind === 'Zararli' ? <Bug className="size-5 text-zinc-500" /> : <Leaf className="size-5 text-zinc-500" />}
                <p className="flex-1 font-semibold">{g.name}</p>
                <Badge>{g.crop}</Badge>
                <Badge className={g.kind === 'Zararli' ? '' : ''}>{g.kind === 'Zararli' ? 'Zararlı' : 'Hastalık'}</Badge>
              </div>
              <p><b>Belirtiler:</b> {g.symptoms}</p>
              <p className="flex gap-1.5"><CalendarClock className="mt-0.5 size-5 shrink-0 text-zinc-600" /><span><b>Risk dönemi:</b> {g.riskPeriod}</span></p>
              <p className="flex gap-1.5 rounded-xl bg-forest-50 p-2"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-forest-800" /><span><b>Mücadele:</b> {g.control}</span></p>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
