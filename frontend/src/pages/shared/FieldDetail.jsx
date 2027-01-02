import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, FileText, MessageCircle, Pencil, Phone, Plus, ShieldAlert, Trash2 } from 'lucide-react'
import { complianceApi, fieldsApi, prescriptionsApi, satelliteApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { useChat } from '../../context/ChatContext'
import { IRRIGATION, fmtDate, fmtNum } from '../../constants'
import { Button, Card, ErrorBox, PageTitle, Sheet, Spinner, Tabs, useLoad, useToast } from '../../components/ui'
import ActivityTimeline from '../../components/ActivityTimeline'
import ActivityForm from '../../components/ActivityForm'
import WeatherPanel from '../../components/WeatherPanel'
import MapLinks from '../../components/MapLinks'
import { StatusBadge } from '../../components/RxBits'
import CropList from '../../components/CropList'
import FieldMap from '../../components/FieldMap'
import { FieldHealthPanel } from './FieldHealth'

export default function FieldDetail() {
  const { id } = useParams()
  const { user, isEngineer } = useAuth()
  const { openWith } = useChat()
  const toast = useToast()
  const field = useLoad(() => fieldsApi.get(id), [id])
  const acts = useLoad(() => fieldsApi.activities(id), [id])
  const phi = useLoad(() => complianceApi.phi(id), [id])
  const rxs = useLoad(() => prescriptionsApi.list({ fieldId: id }), [id])
  const sat = useLoad(satelliteApi.status)
  const [params] = useSearchParams()
  const [picked, setTab] = useState(params.get('sekme') === 'saglik' ? 'health' : null)
  const navigate = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)

  const tab = picked ?? (sat.loading ? null : sat.data?.enabled ? 'health' : 'activities')
  if (field.loading) return <Spinner />
  if (field.error) return <ErrorBox error={field.error} />
  const f = field.data
  const mine = f.userId === user.id

  const saveActivity = async (dto) => {
    setSaving(true)
    try {
      const r = editing ? await fieldsApi.updateActivity(editing.id, dto) : await fieldsApi.addActivity(id, dto)
      toast(r.message); setAdding(false); setEditing(null); acts.reload(); field.reload(); phi.reload()
    } catch (e) { toast(e.message, 'error') } finally { setSaving(false) }
  }
  const deleteActivity = async (a) => {
    try { const r = await fieldsApi.removeActivity(a.id); toast(r.message || 'Uygulama silindi.'); acts.reload(); field.reload() } catch (e) { toast(e.message, 'error') }
  }
  const reviewActivity = async (a, status, note) => {
    try { const r = await fieldsApi.reviewActivity(a.id, status, note); toast(r.message); acts.reload() } catch (e) { toast(e.message, 'error') }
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
        </div>} />
      {mine && (
        <Button className="mb-4 h-14 w-full text-lg" onClick={() => setAdding(true)}><Plus className="size-6" />Yeni uygulama ekle</Button>
      )}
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

      <Tabs value={tab} onChange={setTab} tabs={[...(sat.data?.enabled ? [{ value: 'health', label: 'Durum' }] : []), { value: 'activities', label: `Uygulamalar (${acts.data?.length ?? f.activityCount})` }, { value: 'crops', label: 'Mahsuller' }, { value: 'rx', label: 'Reçeteler' }, { value: 'weather', label: 'Hava' }, { value: 'notes', label: 'Notlar' }]} />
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
          {acts.loading ? <Spinner /> : (
            <ActivityTimeline items={acts.data}
              onEdit={mine ? (a) => setEditing(a) : undefined} onDelete={mine ? deleteActivity : undefined}
              onReview={isEngineer && !mine ? reviewActivity : undefined} />
          )}
        </div>
      )}
      {tab === 'weather' && <WeatherPanel fieldId={f.id} />}
      {tab === 'health' && <FieldHealthPanel field={f} />}
      {tab === 'notes' && (
        <Card><pre className="whitespace-pre-wrap font-sans text-sm text-zinc-700">{f.note || 'Not yok. Fide hesaplama sonuçlarını buraya kaydedebilirsiniz.'}</pre></Card>
      )}

      <Sheet open={adding || !!editing} onClose={() => { setAdding(false); setEditing(null) }} title={editing ? 'Uygulamayı düzenle' : `Yeni uygulama · ${f.name}`}>
        <ActivityForm key={editing?.id ?? 'new'} fieldId={f.id} initial={editing} onSubmit={saveActivity} saving={saving} submitLabel={editing ? 'Değişiklikleri kaydet' : 'Kaydet'} />
      </Sheet>
    </div>
  )
}
