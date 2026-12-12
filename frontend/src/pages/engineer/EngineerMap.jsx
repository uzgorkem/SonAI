import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, Map, Megaphone, MessagesSquare, Phone, Tractor, Wheat } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { dashboardApi, fieldsApi, usersApi, weatherApi } from '../../api/services'
import { ACTIVITY, CROPS, fmtDate, fmtNum } from '../../constants'
import { Card, PageTitle, Select, Spinner, useLoad } from '../../components/ui'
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
    </div>
  )
}

const Stat = ({ icon: Icon, label, value, to }) => {
  const body = (
    <div className="bg-white px-4 py-3 hover:bg-zinc-50">
      <p className="flex items-center gap-1.5 text-xs text-zinc-500"><Icon className="size-3.5" />{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

export default function EngineerMap() {
  const fields = useLoad(fieldsApi.list)
  const dash = useLoad(dashboardApi.get)
  const farmers = useLoad(usersApi.farmers)
  const [crop, setCrop] = useState('')
  const shown = (fields.data ?? []).filter((f) => !crop || f.crop === crop)
  const d = dash.data
  const chart = d ? Object.entries(d.decareByCrop).map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v) : []

  return (
    <div className="space-y-4">
      <PageTitle icon={Map} title="Bölge haritası" sub="Tüm çiftçilerin arazileri" />
      {d && (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 md:grid-cols-4">
          <Stat icon={Tractor} label="Çiftçi" value={d.farmerCount} />
          <Stat icon={Wheat} label={`Arazi · ${fmtNum(d.totalDecare)} da`} value={d.fieldCount} />
          <Stat icon={MessagesSquare} label="Bekleyen soru" value={d.pendingQuestions} to="/sorular" />
          <Stat icon={Megaphone} label="Aktif uyarı" value={d.activeAlerts} to="/uyarilar" />
        </div>
      )}
      <Select label="Ürüne göre filtrele" value={crop} onChange={(e) => setCrop(e.target.value)}>
        <option value="">Tüm ürünler</option>{CROPS.map((c) => <option key={c}>{c}</option>)}
      </Select>
      {fields.loading ? <Spinner /> : <FieldMap fields={shown} height="55vh" locate={false} renderPopup={(f) => <FieldPopup f={f} />} />}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="mb-2 text-sm font-medium text-zinc-700">Ürün bazında ekili alan (dekar)</p>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={chart} layout="vertical" margin={{ left: 10, right: 16 }}>
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={70} tick={{ fontSize: 13 }} />
                <Tooltip formatter={(v) => [`${fmtNum(v)} da`, 'Alan']} />
                <Bar dataKey="v" radius={[0, 3, 3, 0]} fill="#186a3b" barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <p className="mb-1 text-sm font-medium text-zinc-700">Çiftçiler</p>
          <ul className="divide-y">
            {farmers.data?.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2 py-2">
                <div><p className="font-semibold">{u.fullName}</p><p className="text-sm text-zinc-600">{u.district} / {u.village} · {u.crops.join(', ')}</p></div>
                <p className="text-right text-sm text-zinc-500">{u.fieldCount} arazi<br />{fmtNum(u.totalDecare)} da</p>
              </li>
            ))}
          </ul>
          {d && <p className="mt-2 flex items-center gap-1 text-sm text-zinc-700"><Bot className="size-4" />Son 7 günde {d.aiAnalysesLast7Days} AI analizi</p>}
        </Card>
      </div>
    </div>
  )
}
