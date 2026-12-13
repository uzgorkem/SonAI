import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CloudRain, Droplets, Snowflake, SprayCan, Wind, CircleCheck } from 'lucide-react'
import { weatherApi } from '../api/services'
import { Card, ErrorBox, Spinner, cx, useLoad } from './ui'
import { fmtNum } from '../constants'
import { DEMO } from '../api/client'
import { LOC, t } from '../i18n/core'

const WARN_ICON = { frost: Snowflake, wind: Wind, spray: SprayCan, rain: CloudRain }
const LEVEL = { danger: 'text-red-600', warning: 'text-amber-600', ok: 'text-forest-700', info: 'text-zinc-400' }
const dayLabel = (d) => new Date(d).toLocaleDateString(LOC(), { day: '2-digit', month: '2-digit' })
const weekday = (d) => new Date(d).toLocaleDateString(LOC(), { weekday: 'short' })

export default function WeatherPanel({ fieldId, compact = false }) {
  const { data: w, loading, error } = useLoad(() => weatherApi.byField(fieldId), [fieldId])
  if (loading) return <Spinner label="Hava durumu alınıyor…" />
  if (error) return <ErrorBox error={error} />

  const chart = [...w.past, ...w.forecast].map((d) => ({ ...d, label: dayLabel(d.date) }))
  const todayLabel = w.forecast[0] && dayLabel(w.forecast[0].date)

  return (
    <div className="space-y-4">
      {w.isDemoData && (
        <p className="text-xs text-zinc-500">
          {DEMO ? 'Önizlemede örnek hava verisi gösteriliyor. Gerçek kurulumda veriler Open-Meteo\'dan gelir.' : 'Örnek veri gösteriliyor: sunucu Open-Meteo\'ya ulaşamadı.'}
        </p>
      )}

      <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {w.warnings.map((x, i) => {
          const Icon = WARN_ICON[x.type] || CircleCheck
          return (
            <li key={i} className="flex gap-3 px-4 py-3">
              <Icon className={cx('mt-0.5 size-5 shrink-0', LEVEL[x.level])} />
              <div><p className="font-medium">{x.title}</p><p className="text-sm text-zinc-600">{x.message}</p></div>
            </li>
          )
        })}
      </ul>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <div className="grid min-w-[560px] grid-cols-7 divide-x divide-zinc-100">
          {w.forecast.map((d, i) => (
            <div key={d.date} className="px-2 py-3 text-center">
              <p className={cx('text-xs font-medium', i === 0 ? 'text-forest-800' : 'text-zinc-500')}>{i === 0 ? 'Bugün' : weekday(d.date)}</p>
              <p className="mt-1 text-lg font-semibold">{fmtNum(d.tempMax)}°</p>
              <p className={cx('text-sm', d.tempMin <= 0 ? 'font-medium text-sky-700' : 'text-zinc-500')}>{fmtNum(d.tempMin)}°</p>
              <p className="mt-2 flex items-center justify-center gap-0.5 text-xs text-zinc-500"><Droplets className="size-3.5" />{fmtNum(d.precipitation, 1)}</p>
              <p className="flex items-center justify-center gap-0.5 text-xs text-zinc-500"><Wind className="size-3.5" />{fmtNum(d.windMax)}</p>
            </div>
          ))}
        </div>
      </div>

      {!compact && (
        <Card>
          <p className="mb-3 text-sm font-medium text-zinc-700">Son 14 gün ve 7 günlük tahmin</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chart} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#f4f4f5" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} interval={2} />
                <YAxis yAxisId="t" tick={{ fontSize: 12 }} unit="°" />
                <YAxis yAxisId="p" orientation="right" tick={{ fontSize: 12 }} unit="mm" width={46} />
                <Tooltip formatter={(v, n) => [fmtNum(v, 1), n]} />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <ReferenceLine yAxisId="t" y={0} stroke="#a1a1aa" strokeDasharray="4 4" />
                {todayLabel && <ReferenceLine yAxisId="t" x={todayLabel} stroke="#a1a1aa" label={{ value: t('Bugün'), fontSize: 12, position: 'insideTopLeft' }} />}
                <Bar yAxisId="p" dataKey="precipitation" name="Yağış (mm)" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
                <Line yAxisId="t" type="monotone" dataKey="tempMax" name="En yüksek °C" stroke="#18181b" strokeWidth={2} dot={false} />
                <Line yAxisId="t" type="monotone" dataKey="tempMin" name="En düşük °C" stroke="#186a3b" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-zinc-500">Kaynak: {w.source} · Ortalama nem son 7 gün: %{fmtNum(w.past.slice(-7).reduce((a, d) => a + d.humidityMean, 0) / Math.max(1, Math.min(7, w.past.length)))}</p>
        </Card>
      )}
    </div>
  )
}
