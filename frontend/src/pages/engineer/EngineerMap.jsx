import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Map, Phone, Users } from 'lucide-react'
import { fieldsApi, usersApi, weatherApi } from '../../api/services'
import { ACTIVITY, CROPS, fmtDate, fmtNum } from '../../constants'
import { Card, Empty, PageTitle, Select, Spinner, useLoad } from '../../components/ui'
import FieldMap from '../../components/FieldMap'
import MapLinks from '../../components/MapLinks'

/** Harita noktasına tıklanınca: çiftçi, ürün, son uygulamalar ve hava özeti. */
function FieldPopup({ f }) {
  const acts = useLoad(() => fieldsApi.activities(f.id), [f.id])
  const wx = useLoad(() => weatherApi.byField(f.id), [f.id])
  return (
    <div className="w-60 space-y-1.5">
      <p className="text-base font-semibold">{f.name}</p>
      <p><b>{f.farmerName}</b> {f.farmerPhone && <a href={`tel:${f.farmerPhone}`} className="inline-flex items-center gap-0.5"><Phone className="size-3.5" />{f.farmerPhone}</a>}</p>
      <p>{f.crop} · {fmtNum(f.areaDecare, 1)} da · ekim {fmtDate(f.plantingDate)}</p>
      <div className="border-t pt-1">
        <p className="font-semibold">Son uygulamalar</p>
        {acts.loading ? '…' : acts.data?.slice(0, 3).map((a) => <p key={a.id}>{fmtDate(a.date)}: {ACTIVITY[a.type]?.label} {a.product && `(${a.product})`}</p>)}
        {acts.data?.length === 0 && <p>Kayıt yok</p>}
      </div>
      <div className="border-t pt-1">
        <p className="font-semibold">Hava (3 gün)</p>
        {wx.loading ? '…' : wx.data && (
          <>
            <p>{wx.data.forecast.slice(0, 3).map((d) => `${fmtNum(d.tempMin)}/${fmtNum(d.tempMax)}°`).join(' · ')}</p>
            {wx.data.warnings.filter((w) => w.level !== 'ok' && w.level !== 'info').map((w) => <p key={w.type} className="font-semibold text-red-800">⚠ {w.title}</p>)}
          </>
        )}
      </div>
      <div className="border-t pt-1"><MapLinks lat={f.latitude} lng={f.longitude} compact /></div>
      <Link to={`/arazi/${f.id}`} className="block pt-1 font-semibold text-forest-800 underline">Arazi detayı →</Link>
      <Link to={`/arazi/${f.id}?sekme=saglik`} className="block pt-1 font-semibold text-forest-800 underline">Tarla sağlığı (uydu) →</Link>
    </div>
  )
}


export default function EngineerMap() {
  const fields = useLoad(fieldsApi.list)
  const farmers = useLoad(usersApi.farmers)
  const [params, setParams] = useSearchParams()
  const [crop, setCrop] = useState('')
  const farmer = params.get('ciftci') || ''
  const shown = (fields.data ?? []).filter((f) => (!crop || f.crop === crop) && (!farmer || String(f.userId) === farmer))

  return (
    <div className="space-y-4">
      <PageTitle icon={Map} title="Bölge haritası" sub="Takip isteğini onayladığınız çiftçilerin arazileri" />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Çiftçi" value={farmer} onChange={(e) => setParams(e.target.value ? { ciftci: e.target.value } : {}, { replace: true })}>
          <option value="">Tüm çiftçilerim</option>{farmers.data?.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
        </Select>
        <Select label="Ürün" value={crop} onChange={(e) => setCrop(e.target.value)}>
          <option value="">Tüm ürünler</option>{CROPS.map((c) => <option key={c}>{c}</option>)}
        </Select>
      </div>
      {farmers.data?.length === 0 && <Empty icon={Users} title="Henüz bağlı çiftçiniz yok">Çiftçiler sizi takip edip siz onayladığınızda arazileri burada görünür. <Link to="/ciftcilerim" className="font-medium text-forest-700">İstekleri gör</Link></Empty>}
      {fields.loading ? <Spinner /> : <FieldMap fields={shown} height="55vh" locate={false} renderPopup={(f) => <FieldPopup f={f} />} />}

      <div className="mt-4">
        <Card>
          <p className="mb-1 text-sm font-medium text-zinc-700">Çiftçiler</p>
          <ul className="divide-y divide-zinc-100">
            {farmers.data?.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2 py-2">
                <div><Link to={`/harita?ciftci=${u.id}`} className="font-medium hover:text-forest-700">{u.fullName}</Link><p className="text-sm text-zinc-500">{u.district} / {u.village} · {u.crops.join(', ')}</p></div>
                <p className="text-right text-sm text-zinc-500">{u.fieldCount} arazi<br />{fmtNum(u.totalDecare)} da</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
