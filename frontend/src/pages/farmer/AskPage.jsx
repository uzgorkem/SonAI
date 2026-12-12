import { useState } from 'react'
import { MessagesSquare, Send } from 'lucide-react'
import { fieldsApi, questionsApi } from '../../api/services'
import { Button, Card, Empty, Input, PageTitle, Select, Spinner, Tabs, Textarea, useLoad, useToast } from '../../components/ui'
import PhotoInput from '../../components/PhotoInput'
import QuestionCard from '../../components/QuestionCard'
import Community from '../shared/Community'

function AskEngineer() {
  const toast = useToast()
  const fields = useLoad(fieldsApi.list)
  const list = useLoad(questionsApi.list)
  const [q, setQ] = useState({ title: '', body: '', fieldId: '', photoUrl: null })
  const [saving, setSaving] = useState(false)

  const send = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      const r = await questionsApi.create({ ...q, fieldId: q.fieldId ? +q.fieldId : null })
      toast(r.message); setQ({ title: '', body: '', fieldId: '', photoUrl: null }); list.reload()
    } catch (x) { toast(x.message, 'error') } finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <Card>
        <form className="space-y-3" onSubmit={send}>
          <Select label="Arazi" value={q.fieldId} onChange={(e) => setQ({ ...q, fieldId: e.target.value })}>
            <option value="">Genel soru</option>
            {fields.data?.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.crop})</option>)}
          </Select>
          <Input label="Konu" required value={q.title} onChange={(e) => setQ({ ...q, title: e.target.value })} placeholder="Örn. Buğdayda sararma" />
          <Textarea label="Açıklama" required value={q.body} onChange={(e) => setQ({ ...q, body: e.target.value })} />
          <PhotoInput value={q.photoUrl} onChange={(photoUrl) => setQ({ ...q, photoUrl })} />
          <Button className="w-full" size="lg" loading={saving}><Send className="size-5" />Mühendise gönder</Button>
        </form>
      </Card>
      <h2 className="pt-2 text-sm font-semibold text-zinc-500">Sorularım</h2>
      {list.loading ? <Spinner /> : list.data?.length ? list.data.map((x) => <QuestionCard key={x.id} q={x} />) : <Empty title="Henüz soru sormadınız" />}
    </div>
  )
}

export default function AskPage() {
  const [tab, setTab] = useState('ask')
  return (
    <div>
      <PageTitle icon={MessagesSquare} title="Danış" />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'ask', label: 'Mühendise sor' }, { value: 'feed', label: 'Çiftçi topluluğu' }]} />
      {tab === 'ask' ? <AskEngineer /> : <Community embedded />}
    </div>
  )
}
