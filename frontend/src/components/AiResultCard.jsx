import { fileUrl } from '../api/client'
import { fmtDateTime } from '../constants'
import { Badge, Card, cx } from './ui'

const pct = (c) => Math.round(c * 100)
const barColor = (c) => (c >= 0.6 ? 'bg-red-700' : c >= 0.3 ? 'bg-soil-500' : 'bg-stone-500')

/** Modül 7: Analiz sonucu (olasılıklar, güven skoru, ilk önlemler). */
export default function AiResultCard({ a, showFarmer, children }) {
  const top = a.candidates[0]
  return (
    <Card className="space-y-3">
      <div className="flex gap-3">
        {a.photoUrl && <img src={fileUrl(a.photoUrl)} alt="" className="size-24 shrink-0 rounded-xl object-cover" />}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-stone-600">{a.crop}{a.fieldName && ` · ${a.fieldName}`}{showFarmer && ` · ${a.farmerName}`} · {fmtDateTime(a.createdAt)}</p>
          <p className="text-xl font-extrabold leading-tight">{a.topDiagnosis}</p>
          <Badge className="mt-1 bg-forest-800 text-white">Güven: %{pct(a.confidence)}</Badge>
          {a.provider === 'demo' && <Badge className="ml-1 mt-1 bg-stone-200 text-stone-800">Demo analiz</Badge>}
        </div>
      </div>
      {a.symptoms && <p className="rounded-xl bg-stone-100 p-2 text-stone-800">“{a.symptoms}”</p>}

      <div className="space-y-2">
        <p className="font-bold">Olası nedenler</p>
        {a.candidates.map((c) => (
          <div key={c.name}>
            <div className="flex justify-between gap-2 text-[15px]"><span className="font-semibold">{c.name} <span className="font-normal text-stone-600">({c.kind})</span></span><span className="font-bold">%{pct(c.confidence)}</span></div>
            <div className="h-3 rounded-full bg-stone-200"><div className={cx('h-3 rounded-full', barColor(c.confidence))} style={{ width: `${pct(c.confidence)}%` }} /></div>
          </div>
        ))}
      </div>

      {top?.firstSteps?.length > 0 && (
        <div className="rounded-xl border-2 border-forest-700 bg-forest-50 p-3">
          <p className="font-bold text-forest-900">İlk önlemler</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">{top.firstSteps.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}
      <p className="text-sm text-stone-600">Bu sonuç ön değerlendirmedir; ilaç kullanmadan önce mühendise danışın.</p>
      {children}
    </Card>
  )
}
