import { useState } from 'react'
import { MessagesSquare } from 'lucide-react'
import { questionsApi } from '../../api/services'
import { Button, Empty, PageTitle, Spinner, Tabs, Textarea, useLoad, useToast } from '../../components/ui'
import QuestionCard from '../../components/QuestionCard'

function AnswerBox({ q, onDone }) {
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async () => {
    setBusy(true)
    try { const r = await questionsApi.answer(q.id, text); toast(r.message); onDone() } catch (e) { toast(e.message, 'error') } finally { setBusy(false) }
  }
  return (
    <div className="mt-3 space-y-2">
      <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Yanıtınızı yazın…" />
      <Button className="w-full" loading={busy} disabled={!text.trim()} onClick={send}>Yanıtla</Button>
    </div>
  )
}

export default function EngineerQuestions() {
  const list = useLoad(questionsApi.list)
  const [tab, setTab] = useState('Bekliyor')
  const items = list.data?.filter((q) => q.status === tab) ?? []
  const count = (s) => list.data?.filter((q) => q.status === s).length ?? 0
  return (
    <div className="space-y-4">
      <PageTitle icon={MessagesSquare} title="Çiftçi soruları" />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'Bekliyor', label: `Bekleyen (${count('Bekliyor')})` }, { value: 'Yanitlandi', label: `Yanıtlanan (${count('Yanitlandi')})` }]} />
      {list.loading ? <Spinner /> : items.length === 0 ? <Empty title="Bu listede soru yok" /> : items.map((q) => (
        <QuestionCard key={q.id} q={q} showFarmer>{q.status === 'Bekliyor' && <AnswerBox q={q} onDone={list.reload} />}</QuestionCard>
      ))}
    </div>
  )
}
