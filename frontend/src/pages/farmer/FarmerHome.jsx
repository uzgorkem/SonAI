import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Map, Plus } from 'lucide-react'
import { FieldHealthLine } from '../../components/satellite'
import { alertsApi, fieldsApi, satelliteApi } from '../../api/services'
import { Button, Empty, ErrorBox, PageTitle, SectionTitle, Spinner, useLoad } from '../../components/ui'
import FieldMap from '../../components/FieldMap'
import AlertList from '../../components/AlertList'
import MapLinks from '../../components/MapLinks'
import { IRRIGATION, fmtDate, fmtNum } from '../../constants'

export default function FarmerHome() {
  const fields = useLoad(fieldsApi.list)
  const alerts = useLoad(alertsApi.active)
  const sat = useLoad(satelliteApi.overview)
  const health = Object.fromEntries((sat.data?.enabled ? sat.data.items : []).map((i) => [i.fieldId, i]))
  const navigate = useNavigate()

  return (
    <div>
      <PageTitle title="Arazilerim" sub={fields.data ? `${fields.data.length} arazi · ${fmtNum(fields.data.reduce((a, f) => a + f.areaDecare, 0))} dekar` : null}
        action={<Button size="sm" onClick={() => navigate('/araziler/yeni')}><Plus className="size-4" />Arazi ekle</Button>} />

      {alerts.data?.length > 0 && (
        <div className="mb-5"><AlertList alerts={alerts.data} /></div>
      )}

      {fields.loading ? <Spinner /> : (
        <FieldMap fields={fields.data ?? []} height="38vh" locate={false}
          renderPopup={(f) => (
            <div className="space-y-1.5">
              <Link to={`/arazi/${f.id}`} className="block font-medium text-forest-800 underline">{f.name} · {f.crop}</Link>
              <MapLinks lat={f.latitude} lng={f.longitude} compact />
            </div>
          )} />
      )}

      <ErrorBox error={fields.error} />
      <SectionTitle>Araziler</SectionTitle>
      {fields.data?.length === 0 ? <Empty icon={Map} title="Henüz arazi eklemediniz">“Arazi ekle” ile haritada sınırlarını çizin.</Empty> : (
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          {fields.data?.map((f) => (
            <li key={f.id}>
              <Link to={`/arazi/${f.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-zinc-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{f.name}</p>
                  <p className="truncate text-sm text-zinc-500">{f.crop} · {fmtNum(f.areaDecare, 1)} dönüm ({fmtNum(f.areaM2)} m²) · {IRRIGATION[f.irrigationType]}</p>
                  {health[f.id] && <FieldHealthLine item={health[f.id]} />}
                </div>
                <div className="hidden text-right text-sm text-zinc-500 sm:block">{f.activityCount} uygulama<br />{fmtDate(f.lastActivityDate)}</div>
                <ChevronRight className="size-5 text-zinc-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}

    </div>
  )
}
