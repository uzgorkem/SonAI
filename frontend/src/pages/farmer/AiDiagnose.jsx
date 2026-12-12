import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bot, Send, ScanSearch } from 'lucide-react'
import { aiApi, fieldsApi, questionsApi } from '../../api/services'
import { CROPS } from '../../constants'
import { Button, Card, PageTitle, Select, Textarea, useLoad, useToast } from '../../components/ui'
import PhotoInput from '../../components/PhotoInput'
import AiResultCard from '../../components/AiResultCard'

export default function AiDiagnose() {
  const toast = useToast()
  const navigate = useNavigate()
  const fields = useLoad(fieldsApi.list)
  const history = useLoad(aiApi.list)
  const [f, setF] = useState({ crop: '', fieldId: '', symptoms: '', photoUrl: null })
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)

  const pickField = (id) => {
    const fld = fields.data?.find((x) => String(x.id) === id)
    setF({ ...f, fieldId: id, crop: fld ? fld.crop : f.crop })
  }

  const analyze = async (e) => {
    e.preventDefault()
    setBusy(true); setResult(null)
    try { setResult(await aiApi.analyze({ ...f, fieldId: f.fieldId ? +f.fieldId : null })); history.reload() }
    catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }

  const sendToEngineer = async (a) => {
    setSending(true)
    try {
      const r = await questionsApi.create({
        title: `AI teşhisi: ${a.topDiagnosis}`, body: a.symptoms || 'Yapay zeka sonucunu kontrol eder misiniz?',
        fieldId: a.fieldId, aiAnalysisId: a.id, photoUrl: a.photoUrl,
      })
      toast(r.message); navigate('/danis')
    } catch (x) { toast(x.message, 'error') } finally { setSending(false) }
  }

  return (
    <div className="space-y-4">
      <PageTitle icon={Bot} title="AI ile hastalık sorgula" sub="Fotoğraf çekin, ürünü seçin, belirtiyi kısaca yazın." />
      <Card>
        <form onSubmit={analyze} className="space-y-3">
          <PhotoInput value={f.photoUrl} onChange={(photoUrl) => setF({ ...f, photoUrl })} label="Bitki / yaprak fotoğrafı çek veya yükle" />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Arazi" hint="(isteğe bağlı)" value={f.fieldId} onChange={(e) => pickField(e.target.value)}>
              <option value="">—</option>
              {fields.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select>
            <Select label="Ürün" required value={f.crop} onChange={(e) => setF({ ...f, crop: e.target.value })}>
              <option value="">Seçin…</option>{CROPS.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </div>
          <Textarea label="Belirti" value={f.symptoms} onChange={(e) => setF({ ...f, symptoms: e.target.value })}
            placeholder="Örn. Yapraklarda sarı lekeler, alt yapraklardan başladı" />
          <Button className="w-full" size="lg" loading={busy} disabled={!f.crop}><ScanSearch className="size-5" />Analiz et</Button>
        </form>
      </Card>

      {result && (
        <AiResultCard a={result}>
          <Button className="w-full" size="lg" variant="amber" loading={sending} onClick={() => sendToEngineer(result)}>
            <Send className="size-5" />Bu sonucu uzman mühendise gönder
          </Button>
        </AiResultCard>
      )}

      {history.data?.filter((h) => h.id !== result?.id).length > 0 && (
        <section className="space-y-3">
          <h2 className="pt-2 text-sm font-semibold text-zinc-500">Önceki analizler</h2>
          {history.data.filter((h) => h.id !== result?.id).map((h) => (
            <AiResultCard key={h.id} a={h}>
              <Button variant="outline" className="w-full" onClick={() => sendToEngineer(h)} loading={sending}><Send className="size-5" />Mühendise gönder</Button>
            </AiResultCard>
          ))}
        </section>
      )}
    </div>
  )
}
