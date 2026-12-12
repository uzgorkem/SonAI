import { Bot, CheckCircle2, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fileUrl } from '../api/client'
import { fmtDateTime } from '../constants'
import { Badge, Card } from './ui'

export default function QuestionCard({ q, showFarmer, children }) {
  const answered = q.status === 'Yanitlandi'
  return (
    <Card className={answered ? '' : 'border border-zinc-300'}>
      <div className="flex flex-wrap items-center gap-2">
        {answered
          ? <Badge className="bg-forest-50 text-forest-800"><CheckCircle2 className="size-3.5" />Yanıtlandı</Badge>
          : <Badge className="bg-amber-50 text-amber-800"><Clock className="size-3.5" />Bekliyor</Badge>}
        <span className="text-sm text-zinc-600">{showFarmer && <b>{q.farmerName} · </b>}{fmtDateTime(q.createdAt)}</span>
      </div>
      <p className="mt-2 font-semibold">{q.title}</p>
      <p className="text-zinc-800">{q.body}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        {q.fieldName && <Link to={`/arazi/${q.fieldId}`} className="rounded-full bg-zinc-200 px-2.5 py-0.5 font-semibold underline">{q.fieldName} · {q.crop}</Link>}
        {q.aiTopDiagnosis && <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 font-semibold text-sky-900"><Bot className="size-4" />AI: {q.aiTopDiagnosis} (%{Math.round(q.aiConfidence * 100)})</span>}
      </div>
      {q.photoUrl && <img src={fileUrl(q.photoUrl)} alt="" className="mt-2 h-36 rounded-xl object-cover" />}
      {answered && (
        <div className="mt-3 rounded-xl border-l-8 border-forest-800 bg-forest-50 p-3">
          <p className="text-sm font-semibold text-forest-800">{q.answeredByName} · {fmtDateTime(q.answeredAt)}</p>
          <p className="mt-0.5">{q.answer}</p>
        </div>
      )}
      {children}
    </Card>
  )
}
