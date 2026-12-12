import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Phone, Plus } from 'lucide-react'
import { fieldsApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { ACTIVITY, IRRIGATION, fmtDate, fmtNum, today } from '../../constants'
import { Button, Card, ErrorBox, Input, PageTitle, Sheet, Spinner, Tabs, Textarea, useLoad, useToast } from '../../components/ui'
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
            className={`h-11 rounded-lg border px-1 text-sm font-medium ${a.type === k ? 'border-forest-800 bg-forest-800 text-white' : 'border-zinc-300 text-zinc-700 hover:bg-zinc-50'}`}>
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
    <div>
      <Link to={isEngineer ? '/harita' : '/araziler'} className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> {isEngineer ? 'Harita' : 'Araziler'}</Link>
      <PageTitle title={f.name} sub={`${f.crop} · ${f.village || '—'}`}
        action={mine && <Button size="sm" onClick={() => setAdding(true)}><Plus className="size-4" />Uygulama</Button>} />
      <Card className="mb-5 p-0">
        <dl className="grid grid-cols-2 divide-zinc-200 sm:grid-cols-4 sm:divide-x">
          {[['Alan', `${fmtNum(f.areaDecare, 1)} da`], ['Sulama', IRRIGATION[f.irrigationType]], ['Ekim', fmtDate(f.plantingDate)], ['Uygulama', f.activityCount]].map(([k, v]) => (
            <div key={k} className="px-4 py-3"><dt className="text-xs text-zinc-500">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
        {isEngineer && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-200 px-4 py-3 text-sm">
            <span className="text-zinc-500">Çiftçi</span><span className="font-medium">{f.farmerName}</span>
            {f.farmerPhone && <a href={`tel:${f.farmerPhone}`} className="inline-flex items-center gap-1 text-forest-800"><Phone className="size-4" />{f.farmerPhone}</a>}
          </p>
        )}
        <div className="border-t border-zinc-200 p-3"><MapLinks lat={f.latitude} lng={f.longitude} /></div>
      </Card>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'activities', label: 'Uygulamalar' }, { value: 'weather', label: 'Hava' }, { value: 'notes', label: 'Notlar' }]} />

      {tab === 'activities' && (
        <div>
          {acts.loading ? <Spinner /> : <ActivityTimeline items={acts.data} />}
        </div>
      )}
      {tab === 'weather' && <WeatherPanel fieldId={f.id} />}
      {tab === 'notes' && (
        <Card><pre className="whitespace-pre-wrap font-sans text-sm text-zinc-700">{f.note || 'Not yok. Fide hesaplama sonuçlarını buraya kaydedebilirsiniz.'}</pre></Card>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Uygulama kaydı">
        <ActivityForm onSubmit={addActivity} saving={saving} />
      </Sheet>
    </div>
  )
}
