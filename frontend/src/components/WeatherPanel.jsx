import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CloudRain, Droplets, Snowflake, SprayCan, Thermometer, Wind, CircleCheck } from 'lucide-react'
import { weatherApi } from '../api/services'
import { Card, ErrorBox, Spinner, cx, useLoad } from './ui'
import { fmtNum } from '../constants'
import { DEMO } from '../api/client'

const WARN_ICON = { frost: Snowflake, wind: Wind, spray: SprayCan, rain: CloudRain }
const LEVEL = {
  danger: 'bg-red-50 border-red-700 text-red-950',
  warning: 'bg-amber-50 border-amber-600 text-amber-950',
  ok: 'bg-forest-50 border-forest-700 text-forest-900',
  info: 'bg-sky-50 border-sky-700 text-sky-950',
}
const dayLabel = (d) => new Date(d).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })
const weekday = (d) => new Date(d).toLocaleDateString('tr-TR', { weekday: 'short' })

export default function WeatherPanel({ fieldId, compact = false }) {
  const { data: w, loading, error } = useLoad(() => weatherApi.byField(fieldId), [fieldId])
  if (loading) return <Spinner label="Hava durumu alınıyor…" />
  if (error) return <ErrorBox error={error} />

  const chart = [...w.past, ...w.forecast].map((d) => ({ ...d, label: dayLabel(d.date) }))
  const todayLabel = w.forecast[0] && dayLabel(w.forecast[0].date)

  return (
    <div className="space-y-4">
      {w.isDemoData && (
        <p className="rounded-xl border-2 border-dashed border-stone-500 bg-stone-100 p-2 text-sm font-semibold text-stone-800">
          {DEMO ? 'Önizlemede örnek hava verisi gösteriliyor. Gerçek kurulumda veriler Open-Meteo\'dan gelir.' : 'Örnek veri gösteriliyor: sunucu Open-Meteo\'ya ulaşamadı.'}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {w.warnings.map((x, i) => {
          const Icon = WARN_ICON[x.type] || CircleCheck
          return (
            <div key={i} className={cx('flex gap-3 rounded-2xl border-2 p-3', LEVEL[x.level])}>
              <Icon className="mt-0.5 size-7 shrink-0" />
              <div><p className="text-lg font-bold leading-tight">{x.title}</p><p className="mt-0.5">{x.message}</p></div>
            </div>
          )
        })}
      </div>

      <Card className="p-2">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {w.forecast.map((d) => (
            <div key={d.date} className="min-w-[84px] flex-1 rounded-xl bg-forest-50 p-2 text-center">
              <p className="text-sm font-bold uppercase text-forest-800">{weekday(d.date)}</p>
              <p className="text-xs text-stone-600">{dayLabel(d.date)}</p>
              <p className="mt-1 text-xl font-extrabold">{fmtNum(d.tempMax)}°</p>
              <p className={cx('font-semibold', d.tempMin <= 0 ? 'text-sky-800' : 'text-stone-700')}>{fmtNum(d.tempMin)}°</p>
              <p className="mt-1 flex items-center justify-center gap-0.5 text-sm text-sky-900"><Droplets className="size-4" />{fmtNum(d.precipitation, 1)}</p>
              <p className="flex items-center justify-center gap-0.5 text-sm text-stone-700"><Wind className="size-4" />{fmtNum(d.windMax)}</p>
            </div>
          ))}
        </div>
      </Card>

      {!compact && (
        <Card>
          <p className="mb-2 flex items-center gap-2 font-bold"><Thermometer className="size-5" /> Son 14 gün ve 7 günlük tahmin</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chart} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#e7e5e4" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} interval={2} />
                <YAxis yAxisId="t" tick={{ fontSize: 12 }} unit="°" />
                <YAxis yAxisId="p" orientation="right" tick={{ fontSize: 12 }} unit="mm" width={46} />
                <Tooltip formatter={(v, n) => [fmtNum(v, 1), n]} />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <ReferenceLine yAxisId="t" y={0} stroke="#2b6cb0" strokeDasharray="4 4" />
                {todayLabel && <ReferenceLine yAxisId="t" x={todayLabel} stroke="#14170f" label={{ value: 'Bugün', fontSize: 12, position: 'insideTopLeft' }} />}
                <Bar yAxisId="p" dataKey="precipitation" name="Yağış (mm)" fill="#63b3ed" radius={[3, 3, 0, 0]} />
                <Line yAxisId="t" type="monotone" dataKey="tempMax" name="En yüksek °C" stroke="#c05621" strokeWidth={2.5} dot={false} />
                <Line yAxisId="t" type="monotone" dataKey="tempMin" name="En düşük °C" stroke="#1f4d2b" strokeWidth={2.5} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-sm text-stone-600">Kaynak: {w.source} · Ortalama nem son 7 gün: %{fmtNum(w.past.slice(-7).reduce((a, d) => a + d.humidityMean, 0) / Math.max(1, Math.min(7, w.past.length)))}</p>
        </Card>
      )}
    </div>
  )
}
