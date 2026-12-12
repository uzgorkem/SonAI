import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ChevronRight, Hand, Map, Plus } from 'lucide-react'
import { alertsApi, fieldsApi } from '../../api/services'
import { Button, Card, Empty, ErrorBox, PageTitle, Sheet, Spinner, useLoad, useToast } from '../../components/ui'
import FieldMap from '../../components/FieldMap'
import FieldForm from '../../components/FieldForm'
import AlertList from '../../components/AlertList'
import MapLinks from '../../components/MapLinks'
import { CROP_COLORS, IRRIGATION, fmtDate, fmtNum } from '../../constants'

export default function FarmerHome() {
  const fields = useLoad(fieldsApi.list)
  const alerts = useLoad(alertsApi.active)
  const toast = useToast()
  const [picking, setPicking] = useState(false)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)

  const save = async (dto) => {
    setSaving(true)
    try {
      const r = await fieldsApi.create(dto)
      toast(r.message)
      setDraft(null); setPicking(false)
      fields.reload(); alerts.reload()
    } catch (e) { toast(e.message, 'error') } finally { setSaving(false) }
  }

  return (
    <div className="space-y-5">
      {alerts.data?.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-extrabold text-red-900">Mühendisten uyarılar</h2>
          <AlertList alerts={alerts.data} />
        </section>
      )}

      <section>
        <PageTitle icon={Map} title="Arazilerim" sub="Haritaya dokunarak yeni arazi ekleyin."
          action={<Button variant={picking ? 'outline' : 'amber'} onClick={() => { setPicking(!picking); setDraft(null) }}><Plus className="size-5" />{picking ? 'Vazgeç' : 'Arazi ekle'}</Button>} />
        {picking && (
          <p className="mb-2 flex items-center gap-2 rounded-xl bg-soil-100 p-3 font-semibold text-soil-700">
            <Hand className="size-5" /> Arazinizin yerine haritada dokunun veya “Konumum” düğmesine basın.
          </p>
        )}
        {fields.loading ? <Spinner /> : (
          <FieldMap fields={fields.data ?? []} draft={draft} height={picking ? '60vh' : '42vh'}
            onPick={picking ? setDraft : undefined} locate={picking}
            renderPopup={(f) => (
              <div className="space-y-1.5">
                <Link to={`/arazi/${f.id}`} className="block font-bold text-forest-800 underline">{f.name} · {f.crop}</Link>
                <MapLinks lat={f.latitude} lng={f.longitude} compact />
              </div>
            )} />
        )}
      </section>

      <ErrorBox error={fields.error} />
      <section className="grid gap-3 sm:grid-cols-2">
        {fields.data?.length === 0 && <Empty icon={Map} title="Henüz arazi eklemediniz">“Arazi ekle” düğmesine basıp haritada yerini seçin.</Empty>}
        {fields.data?.map((f) => (
          <Link key={f.id} to={`/arazi/${f.id}`}>
            <Card className="flex items-center gap-3 hover:border-forest-700">
              <span className="h-14 w-2 rounded-full" style={{ background: CROP_COLORS[f.crop] || '#1f4d2b' }} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{f.name}</p>
                <p className="text-stone-700">{f.crop} · {fmtNum(f.areaDecare, 1)} da · {IRRIGATION[f.irrigationType]}</p>
                <p className="text-sm text-stone-600">{f.activityCount} uygulama · son: {fmtDate(f.lastActivityDate)}</p>
              </div>
              <ChevronRight className="size-6 text-stone-500" />
            </Card>
          </Link>
        ))}
      </section>

      <Link to="/rehber" className="flex items-center gap-3 rounded-2xl border-2 border-forest-800 bg-white p-4 font-bold text-forest-900">
        <BookOpen className="size-7" /> Hastalık ve zararlı rehberi <ChevronRight className="ml-auto size-6" />
      </Link>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title="Yeni arazi">
        {draft && <FieldForm point={draft} onSubmit={save} saving={saving} />}
      </Sheet>
    </div>
  )
}
