import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, Clock, Info, PencilLine } from 'lucide-react'
import { fieldsApi, satelliteApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { fmtDateTime, fmtNum } from '../../constants'
import { LOC } from '../../i18n/core'
import { Button, Card, ErrorBox, Spinner, cx, useLoad } from '../../components/ui'
import { FindingRow, INDICES, SatelliteMap, SeasonChart, fmtIdx } from '../../components/satellite'

const longDate = (d) => new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'long' })

/** ~2 hafta önceki (10-21 gün) bulutsuz görüntü. */
function previousPoint(series) {
  const last = series.at(-1)
  if (!last) return null
  const gap = (p) => (new Date(last.date) - new Date(p.date)) / 864e5
  return series.filter((p) => gap(p) >= 10 && gap(p) <= 21).sort((a, b) => Math.abs(gap(a) - 14) - Math.abs(gap(b) - 14))[0] ?? null
}

function IndexCard({ k, latest, prev, flagged, active, onClick }) {
  const m = INDICES[k]
  const diff = prev ? latest[k] - prev[k] : null
  return (
    <button type="button" onClick={onClick} className={cx('rounded-xl border bg-white p-4 text-left transition-colors', active ? 'border-forest-800 ring-1 ring-forest-800' : 'border-zinc-200 hover:border-zinc-300')}>
      <span className="flex items-center gap-1.5 text-sm text-zinc-600"><span className="size-2.5 rounded-full" style={{ background: m.color }} />{m.long}</span>
      <span className="mt-1 block text-2xl font-semibold tabular-nums">{fmtIdx(latest[k])}</span>
      {diff != null && (
        <span className={cx('mt-0.5 flex items-center gap-1 text-sm', flagged ? 'font-medium text-red-700' : 'text-zinc-500')}>
          {diff < 0 ? <ArrowDown className="size-3.5" /> : <ArrowUp className="size-3.5" />}
          {fmtIdx(Math.abs(diff))} · 2 hafta öncesine göre
        </span>
      )}
      <span className="mt-1 block text-xs text-zinc-500">{m.desc}</span>
    </button>
  )
}

function StatusNote({ r }) {
  if (!r.statusMessage) return null
  const tone = r.status === 'error' ? 'border-amber-200 bg-amber-50 text-amber-950' : 'border-sky-200 bg-sky-50 text-sky-950'
  return <div className={cx('mb-4 flex gap-2 rounded-lg border px-3 py-2 text-sm', tone)}><Info className="mt-0.5 size-4 shrink-0" /><span>{r.statusMessage}</span></div>
}

export default function FieldHealth() {
  const { id } = useParams()
  const { user } = useAuth()
  const field = useLoad(() => fieldsApi.get(id), [id])
  const all = useLoad(fieldsApi.list)
  const sat = useLoad(() => satelliteApi.byField(id), [id])
  const [layer, setLayer] = useState('ndvi')

  if (field.loading) return <Spinner />
  if (field.error) return <ErrorBox error={field.error} />
  const f = field.data
  const siblings = (all.data ?? []).filter((x) => x.userId === f.userId)
  const r = sat.data
  const prev = r ? previousPoint(r.series) : null
  const flagged = new Set((r?.findings ?? []).filter((x) => x.severity !== 'Bilgi').map((x) => x.index))

  return (
    <div>
      <Link to={`/arazi/${f.id}`} className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> {f.name}</Link>
      <h1 className="text-xl font-semibold tracking-tight text-zinc-900 md:text-2xl">Tarla sağlığı</h1>
      <p className="mt-0.5 text-sm text-zinc-500">
        {[f.crop, `${fmtNum(f.areaDecare, 1)} dönüm`, [f.district, f.city].filter(Boolean).join('/') || f.village, r?.latest && `Son uydu görüntüsü: ${longDate(r.latest.date)}, Sentinel-2`].filter(Boolean).join(' · ')}
      </p>
      {siblings.length > 1 && (
        <div className="mb-4 mt-3 flex gap-2 overflow-x-auto pb-1">
          {siblings.map((x) => (
            <Link key={x.id} to={`/arazi/${x.id}/saglik`} className={cx('h-9 shrink-0 rounded-full border px-4 text-sm font-medium leading-9', x.id === f.id ? 'border-forest-800 bg-forest-800 text-white' : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50')}>{x.name}</Link>
          ))}
        </div>
      )}
      <div className="mt-4" />

      {sat.loading ? <Spinner label="Uydu verisi yükleniyor…" /> : sat.error ? <ErrorBox error={sat.error} /> : !r.enabled ? (
        <Card className="text-sm text-zinc-600">Uydu analizi şu an kapalı.</Card>
      ) : r.status === 'no_boundary' ? (
        <Card>
          <p className="text-sm text-zinc-700">{r.statusMessage}</p>
          {f.userId === user.id && <Link to={`/arazi/${f.id}/duzenle`} className="mt-3 inline-block"><Button size="sm" variant="outline"><PencilLine className="size-4" />Sınırı çiz</Button></Link>}
        </Card>
      ) : (
        <>
          <StatusNote r={r} />

          <Card className="p-0">
            <div className="flex items-baseline justify-between gap-2 px-4 pt-4">
              <h2 className="font-semibold">Tespit edilenler</h2>
              {r.findings.length > 0 && <span className="text-xs text-zinc-500">{r.findings.length} durum · önem sırasına göre</span>}
            </div>
            {r.series.length === 0 ? (
              <p className="flex items-center gap-2 px-4 py-4 text-sm text-zinc-600"><Clock className="size-4" />Veri bekleniyor.</p>
            ) : r.findings.length === 0 ? (
              <p className="flex items-center gap-2 px-4 py-4 text-sm text-zinc-700"><CheckCircle2 className="size-5 text-forest-700" />Uyduda belirgin bir düşüş görünmüyor. Bitki gelişimi olağan seyrinde.</p>
            ) : (
              <ul className="mt-2 divide-y divide-zinc-100 border-t border-zinc-100">
                {r.findings.map((x, i) => <li key={i}><FindingRow f={x} /></li>)}
              </ul>
            )}
          </Card>

          {r.latest && (
            <>
              <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-zinc-500">Ayrıntılar · mühendis ve meraklı çiftçi için</p>
              <div className="grid gap-3 lg:grid-cols-[3fr_2fr]">
                <Card>
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-semibold">Tarla haritası</h2>
                    {r.map && <span className="text-xs text-zinc-500">{longDate(r.map.date)} · bulutsuz</span>}
                  </div>
                  <div className="my-3 flex flex-wrap gap-2">
                    {Object.entries(INDICES).map(([k, m]) => (
                      <button key={k} type="button" onClick={() => setLayer(k)}
                        className={cx('inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium', layer === k ? 'border-forest-800 bg-forest-800 text-white' : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50')}>
                        <span className="size-2 rounded-full" style={{ background: m.color }} />{m.label}
                      </button>
                    ))}
                  </div>
                  {r.map ? <SatelliteMap field={f} map={r.map} layer={layer} /> : <p className="text-sm text-zinc-500">Harita görüntüsü hazırlanıyor.</p>}
                </Card>
                <div className="grid content-start gap-3">
                  {Object.keys(INDICES).map((k) => (
                    <IndexCard key={k} k={k} latest={r.latest} prev={prev} flagged={flagged.has(k)} active={layer === k} onClick={() => setLayer(k)} />
                  ))}
                </div>
              </div>

              <Card className="mt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-semibold">Sezon grafiği</h2>
                  <span className="text-xs text-zinc-500">{r.series.length} bulutsuz görüntü</span>
                </div>
                <SeasonChart series={r.series} layer={layer} />
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-zinc-600">Tablo olarak gör</summary>
                  <div className="mt-2 max-h-64 overflow-y-auto">
                    <table className="w-full text-left tabular-nums">
                      <thead className="text-xs text-zinc-500"><tr><th className="py-1">Tarih</th>{Object.values(INDICES).map((m) => <th key={m.code} className="py-1">{m.long}</th>)}</tr></thead>
                      <tbody className="divide-y divide-zinc-100">
                        {[...r.series].reverse().map((p) => (
                          <tr key={p.date}><td className="py-1">{longDate(p.date)}</td><td>{fmtIdx(p.ndvi)}</td><td>{fmtIdx(p.ndre)}</td><td>{fmtIdx(p.ndmi)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </Card>
            </>
          )}

          <p className="mt-4 text-xs text-zinc-500">
            Uydu verisi haftada bir güncellenir (Sentinel-2, Copernicus). Bulutlu günler otomatik atlanır.
            {r.lastCheckedAt && <> Son kontrol: {fmtDateTime(r.lastCheckedAt)}.</>}
            {r.nextCheckAt && <> Sonraki: {fmtDateTime(r.nextCheckAt)}.</>}
            {' '}Bu sayfa yalnızca durum tespiti yapar; karar için mühendisinize danışın.
          </p>
        </>
      )}
    </div>
  )
}
