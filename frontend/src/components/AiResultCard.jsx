import { fileUrl } from '../api/client'
import { fmtDateTime } from '../constants'
import { Badge, Card, cx } from './ui'

const pct = (c) => Math.round(c * 100)
const barColor = (c) => (c >= 0.3 ? 'bg-forest-700' : 'bg-zinc-300')

/** Modül 7: Analiz sonucu (olasılıklar, güven skoru, ilk önlemler). */
export default function AiResultCard({ a, showFarmer, children }) {
  const top = a.candidates[0]
  return (
    <Card className="space-y-3">
      <div className="flex gap-3">
        {a.photoUrl && <img src={fileUrl(a.photoUrl)} alt="" className="size-24 shrink-0 rounded-xl object-cover" />}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-zinc-600">{a.crop}{a.fieldName && ` · ${a.fieldName}`}{showFarmer && ` · ${a.farmerName}`} · {fmtDateTime(a.createdAt)}</p>
          <p className="text-lg font-semibold leading-tight">{a.topDiagnosis}</p>
          <Badge className="mt-1 bg-forest-50 text-forest-800">Güven: %{pct(a.confidence)}</Badge>
          {a.provider === 'demo' && <Badge className="ml-1 mt-1">Demo analiz</Badge>}
        </div>
      </div>
      {a.symptoms && <p className="rounded-xl bg-zinc-100 p-2 text-zinc-800">“{a.symptoms}”</p>}

      <div className="space-y-2">
        <p className="font-semibold">Olası nedenler</p>
        {a.candidates.map((c) => (
          <div key={c.name}>
            <div className="flex justify-between gap-2 text-sm"><span className="font-medium">{c.name} <span className="font-normal text-zinc-600">({c.kind})</span></span><span className="font-semibold">%{pct(c.confidence)}</span></div>
            <div className="h-1.5 rounded-full bg-zinc-100"><div className={cx('h-1.5 rounded-full', barColor(c.confidence))} style={{ width: `${pct(c.confidence)}%` }} /></div>
          </div>
        ))}
      </div>

      {top?.firstSteps?.length > 0 && (
        <div className="rounded-lg bg-zinc-50 p-3 text-sm">
          <p className="font-semibold text-zinc-900">İlk önlemler</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">{top.firstSteps.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}
      <p className="text-sm text-zinc-600">Bu sonuç ön değerlendirmedir; ilaç kullanmadan önce mühendise danışın.</p>
      {children}
    </Card>
  )
}
