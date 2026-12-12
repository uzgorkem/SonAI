import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Hand, Map, Plus } from 'lucide-react'
import { alertsApi, fieldsApi } from '../../api/services'
import { Button, Empty, ErrorBox, PageTitle, SectionTitle, Sheet, Spinner, useLoad, useToast } from '../../components/ui'
import FieldMap from '../../components/FieldMap'
import FieldForm from '../../components/FieldForm'
import AlertList from '../../components/AlertList'
import MapLinks from '../../components/MapLinks'
import { IRRIGATION, fmtDate, fmtNum } from '../../constants'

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
    <div>
      <PageTitle title="Arazilerim" sub={fields.data ? `${fields.data.length} arazi · ${fmtNum(fields.data.reduce((a, f) => a + f.areaDecare, 0))} dekar` : null}
        action={<Button size="sm" variant={picking ? 'outline' : 'primary'} onClick={() => { setPicking(!picking); setDraft(null) }}>{picking ? 'Vazgeç' : <><Plus className="size-4" />Arazi ekle</>}</Button>} />

      {alerts.data?.length > 0 && (
        <div className="mb-5"><AlertList alerts={alerts.data} /></div>
      )}

      {picking && (
        <p className="mb-2 flex items-center gap-2 text-sm text-zinc-600">
          <Hand className="size-4" /> Haritada arazinizin yerine dokunun.
        </p>
      )}
      {fields.loading ? <Spinner /> : (
        <FieldMap fields={fields.data ?? []} draft={draft} height={picking ? '60vh' : '38vh'}
          onPick={picking ? setDraft : undefined} locate={picking}
          renderPopup={(f) => (
            <div className="space-y-1.5">
              <Link to={`/arazi/${f.id}`} className="block font-medium text-forest-800 underline">{f.name} · {f.crop}</Link>
              <MapLinks lat={f.latitude} lng={f.longitude} compact />
            </div>
          )} />
      )}

      <ErrorBox error={fields.error} />
      <SectionTitle>Araziler</SectionTitle>
      {fields.data?.length === 0 ? <Empty icon={Map} title="Henüz arazi eklemediniz">“Arazi ekle” ile haritada yerini seçin.</Empty> : (
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          {fields.data?.map((f) => (
            <li key={f.id}>
              <Link to={`/arazi/${f.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-zinc-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{f.name}</p>
                  <p className="truncate text-sm text-zinc-500">{f.crop} · {fmtNum(f.areaDecare, 1)} da · {IRRIGATION[f.irrigationType]}</p>
                </div>
                <div className="hidden text-right text-sm text-zinc-500 sm:block">{f.activityCount} uygulama<br />{fmtDate(f.lastActivityDate)}</div>
                <ChevronRight className="size-5 text-zinc-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={!!draft} onClose={() => setDraft(null)} title="Yeni arazi">
        {draft && <FieldForm point={draft} onSubmit={save} saving={saving} />}
      </Sheet>
    </div>
  )
}
