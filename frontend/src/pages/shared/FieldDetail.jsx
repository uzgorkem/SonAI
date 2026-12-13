import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, MessageCircle, Pencil, Phone, Plus, ShieldAlert, Trash2 } from 'lucide-react'
import { complianceApi, fieldsApi, prescriptionsApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { useChat } from '../../context/ChatContext'
import { ACTIVITY, IRRIGATION, fmtDate, fmtNum, today } from '../../constants'
import { Button, Card, ErrorBox, Input, PageTitle, Sheet, Spinner, Tabs, Textarea, useLoad, useToast } from '../../components/ui'
import ActivityTimeline from '../../components/ActivityTimeline'
import WeatherPanel from '../../components/WeatherPanel'
import PhotoInput from '../../components/PhotoInput'
import MapLinks from '../../components/MapLinks'
import { StatusBadge } from '../../components/RxBits'
import CropList from '../../components/CropList'
import FieldMap from '../../components/FieldMap'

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
  const { openWith } = useChat()
  const toast = useToast()
  const field = useLoad(() => fieldsApi.get(id), [id])
  const acts = useLoad(() => fieldsApi.activities(id), [id])
  const phi = useLoad(() => complianceApi.phi(id), [id])
  const rxs = useLoad(() => prescriptionsApi.list({ fieldId: id }), [id])
  const [tab, setTab] = useState('activities')
  const navigate = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)

  if (field.loading) return <Spinner />
  if (field.error) return <ErrorBox error={field.error} />
  const f = field.data
  const mine = f.userId === user.id

  const addActivity = async (dto) => {
    setSaving(true)
    try { const r = await fieldsApi.addActivity(id, dto); toast(r.message); setAdding(false); acts.reload(); field.reload(); phi.reload() }
    catch (e) { toast(e.message, 'error') } finally { setSaving(false) }
  }

  const removeField = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return }
    try { const r = await fieldsApi.remove(f.id); toast(r.message); navigate('/araziler') } catch (e) { toast(e.message, 'error') }
  }

  return (
    <div>
      <Link to={isEngineer ? '/harita' : '/araziler'} className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> {isEngineer ? 'Harita' : 'Araziler'}</Link>
      <PageTitle title={f.name} sub={`${f.crop} · ${f.village || '—'}`}
        action={<div className="flex gap-2">
          <Link to={`/arazi/${f.id}/karne`}><Button size="sm" variant="outline"><FileText className="size-4" />Karne</Button></Link>
          {isEngineer && <Button size="sm" variant="outline" aria-label="Çiftçiye mesaj yaz" onClick={() => openWith(f.userId, { type: 'Arazi', id: f.id }).catch((e) => toast(e.message, 'error'))}><MessageCircle className="size-4" />Yaz</Button>}
          {isEngineer && <Link to={`/receteler/yeni?arazi=${f.id}`}><Button size="sm"><Plus className="size-4" />Reçete</Button></Link>}
          {mine && <Button size="sm" onClick={() => setAdding(true)}><Plus className="size-4" />Uygulama</Button>}
        </div>} />
      {phi.data?.daysLeft > 0 && (
        <div className="mb-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          <span><b>Hasat bekleme süresi:</b> {fmtDate(phi.data.safeHarvestDate)} tarihine kadar ({phi.data.daysLeft} gün) hasat yapılamaz. {phi.data.reason}</span>
        </div>
      )}
      <Card className="mb-5 p-0">
        <dl className="grid grid-cols-2 divide-zinc-200 sm:grid-cols-4 sm:divide-x">
          {[['Alan', `${fmtNum(f.areaDecare, 2)} dönüm · ${fmtNum(f.areaM2)} m²`], ['Sulama', IRRIGATION[f.irrigationType]], ['Ekim', fmtDate(f.plantingDate)], ['Uygulama', f.activityCount]].map(([k, v]) => (
            <div key={k} className="px-4 py-3"><dt className="text-xs text-zinc-500">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
        {isEngineer && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-200 px-4 py-3 text-sm">
            <span className="text-zinc-500">Çiftçi</span><span className="font-medium">{f.farmerName}</span>
            {f.farmerPhone && <a href={`tel:${f.farmerPhone}`} className="inline-flex items-center gap-1 text-forest-800"><Phone className="size-4" />{f.farmerPhone}</a>}
          </p>
        )}
        <div className="border-t border-zinc-200 p-3"><FieldMap fields={[f]} height="220px" locate={false} /></div>
        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 p-3">
          <MapLinks lat={f.latitude} lng={f.longitude} />
          {mine && (
            <div className="ml-auto flex gap-2">
              <Link to={`/arazi/${f.id}/duzenle`}><Button size="sm" variant="outline"><Pencil className="size-4" />Sınırı / bilgileri düzenle</Button></Link>
              <Button size="sm" variant={confirmDelete ? 'danger' : 'ghost'} onClick={removeField} onBlur={() => setConfirmDelete(false)}><Trash2 className="size-4" />{confirmDelete ? 'Silmeyi onayla' : 'Sil'}</Button>
            </div>
          )}
        </div>
      </Card>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'activities', label: 'Uygulamalar' }, { value: 'crops', label: 'Mahsuller' }, { value: 'rx', label: 'Reçeteler' }, { value: 'weather', label: 'Hava' }, { value: 'notes', label: 'Notlar' }]} />
      {tab === 'crops' && <CropList fieldId={f.id} editable={mine} onChange={field.reload} />}
      {tab === 'rx' && (rxs.loading ? <Spinner /> : !rxs.data?.length ? <p className="text-sm text-zinc-500">Bu parsele yazılmış reçete yok.</p> : (
        <Card className="divide-y divide-zinc-200 p-0">
          {rxs.data.map((p) => (
            <Link key={p.id} to={`/receteler/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-50">
              <div className="min-w-0 flex-1"><p className="font-medium">#{p.id} · {p.target || 'Gübreleme / ekim'}</p><p className="truncate text-sm text-zinc-500">{p.items.map((i) => i.productName).join(', ')} · {fmtDate(p.validFrom)}</p></div>
              <StatusBadge status={p.status} />
            </Link>
          ))}
        </Card>
      ))}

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
