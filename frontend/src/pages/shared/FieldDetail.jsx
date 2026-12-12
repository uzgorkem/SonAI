import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Phone, Plus } from 'lucide-react'
import { fieldsApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { ACTIVITY, IRRIGATION, fmtDate, fmtNum, today } from '../../constants'
import { Button, Card, ErrorBox, Input, Select, Sheet, Spinner, Tabs, Textarea, useLoad, useToast } from '../../components/ui'
import ActivityTimeline from '../../components/ActivityTimeline'
import WeatherPanel from '../../components/WeatherPanel'
import PhotoInput from '../../components/PhotoInput'
import MapLinks from '../../components/MapLinks'

function ActivityForm({ onSubmit, saving }) {
  const [a, setA] = useState({ type: 'Gubreleme', date: today(), product: '', dose: '', note: '', photoUrl: null })
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value })
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSubmit(a) }}>
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(ACTIVITY).map(([k, v]) => (
          <button type="button" key={k} onClick={() => setA({ ...a, type: k })}
            className="min-h-12 rounded-xl border-2 px-1 text-[15px] font-bold"
            style={a.type === k ? { background: v.color, borderColor: v.color, color: '#fff' } : { borderColor: '#a8a29e' }}>
            {v.label}
          </button>
        ))}
      </div>
      <Input label="Tarih" type="date" value={a.date} max={today()} onChange={set('date')} required />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Kullanılan ürün" value={a.product} onChange={set('product')} placeholder="Örn. Üre %46" />
        <Input label="Doz" value={a.dose} onChange={set('dose')} placeholder="Örn. 10 kg/da" />
      </div>
      <Textarea label="Not" value={a.note} onChange={set('note')} />
      <PhotoInput value={a.photoUrl} onChange={(photoUrl) => setA({ ...a, photoUrl })} />
      <Button className="w-full" size="lg" loading={saving}>Uygulamayı kaydet</Button>
    </form>
  )
}

export default function FieldDetail() {
  const { id } = useParams()
  const { user, isEngineer } = useAuth()
  const toast = useToast()
  const field = useLoad(() => fieldsApi.get(id), [id])
  const acts = useLoad(() => fieldsApi.activities(id), [id])
  const [tab, setTab] = useState('activities')
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)

  if (field.loading) return <Spinner />
  if (field.error) return <ErrorBox error={field.error} />
  const f = field.data
  const mine = f.userId === user.id

  const addActivity = async (dto) => {
    setSaving(true)
    try { const r = await fieldsApi.addActivity(id, dto); toast(r.message); setAdding(false); acts.reload(); field.reload() }
    catch (e) { toast(e.message, 'error') } finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center gap-1 font-semibold text-forest-800"><ArrowLeft className="size-5" /> Geri</Link>
      <div className="rounded-2xl bg-forest-800 p-4 text-white shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest-100">{f.crop}</p>
        <h1 className="text-2xl font-extrabold">{f.name}</h1>
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[15px] sm:grid-cols-4">
          <p><span className="text-forest-100">Alan:</span> {fmtNum(f.areaDecare, 1)} da</p>
          <p><span className="text-forest-100">Sulama:</span> {IRRIGATION[f.irrigationType]}</p>
          <p><span className="text-forest-100">Ekim:</span> {fmtDate(f.plantingDate)}</p>
          <p><span className="text-forest-100">Mevkii:</span> {f.village || '—'}</p>
        </div>
        <div className="mt-3"><MapLinks lat={f.latitude} lng={f.longitude} dark /></div>
        {isEngineer && (
          <p className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-forest-900 p-2 font-semibold">
            Çiftçi: {f.farmerName}
            {f.farmerPhone && <a href={`tel:${f.farmerPhone}`} className="inline-flex items-center gap-1 underline"><Phone className="size-4" />{f.farmerPhone}</a>}
          </p>
        )}
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'activities', label: 'Uygulamalar' }, { value: 'weather', label: 'Hava' }, { value: 'notes', label: 'Notlar' }]} />

      {tab === 'activities' && (
        <div>
          {mine && <Button className="mb-4 w-full" size="lg" variant="amber" onClick={() => setAdding(true)}><Plus className="size-6" />Uygulama ekle</Button>}
          {acts.loading ? <Spinner /> : <ActivityTimeline items={acts.data} />}
        </div>
      )}
      {tab === 'weather' && <WeatherPanel fieldId={f.id} />}
      {tab === 'notes' && (
        <Card><pre className="whitespace-pre-wrap font-sans text-[17px]">{f.note || 'Not yok. Fide hesaplama sonuçlarını buraya kaydedebilirsiniz.'}</pre></Card>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Uygulama kaydı">
        <ActivityForm onSubmit={addActivity} saving={saving} />
      </Sheet>
    </div>
  )
}
