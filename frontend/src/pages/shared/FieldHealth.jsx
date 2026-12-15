import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, CheckCircle2, Clock, Info, PencilLine } from 'lucide-react'
import { satelliteApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { fmtDateTime } from '../../constants'
import { LOC } from '../../i18n/core'
import { Button, Card, ErrorBox, Spinner, cx, useLoad } from '../../components/ui'
import { FindingRow, HEALTH, INDICES, SatelliteMap, SeasonChart, Sparkline, fmtIdx } from '../../components/satellite'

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

/** Durum kartı: uydu puanı halkası, seviye, tek cümle, göstergeler ve son 8 hafta. */
function ScoreCard({ r }) {
  const h = r.health
  if (!h) return null
  const m = HEALTH[h.level]
  const C = 2 * Math.PI * 50
  const spark = r.series.filter((p) => new Date(r.latest.date) - new Date(p.date) <= 56 * 864e5)
  return (
    <Card className="mb-3 flex flex-wrap items-start gap-5">
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full">
          <circle cx="60" cy="60" r="50" fill="none" stroke="#f1efe8" strokeWidth="12" />
          {h.level !== 'Bos' && <circle cx="60" cy="60" r="50" fill="none" stroke={m.ring} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(h.score / 100) * C} ${C}`} transform="rotate(-90 60 60)" />}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <b className="text-3xl tabular-nums">{h.level === 'Bos' ? '—' : h.score}</b>
          <span className="text-xs text-zinc-500">/ 100</span>
        </div>
      </div>
      <div className="min-w-0 flex-1 basis-60">
        <span className={cx('inline-flex items-center gap-1.5 rounded-full bg-zinc-50 px-2.5 py-1 text-sm font-semibold ring-1 ring-zinc-200', m.text)}><span className={cx('size-2 rounded-full', m.dot)} />{m.label} · uydu puanı</span>
        <p className="mt-2 text-lg font-semibold leading-snug">{h.sentence}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {Object.entries(INDICES).map(([k, x]) => <span key={k} className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-700">{x.label} <b className="tabular-nums">{fmtIdx(r.latest[k])}</b></span>)}
        </div>
        {spark.length > 1 && <div className="mt-3 flex max-w-sm items-center gap-3 text-xs text-zinc-500"><span className="shrink-0">Son 8 hafta</span><Sparkline points={spark} color={m.stroke} /></div>}
      </div>
    </Card>
  )
}

function StatusNote({ r }) {
  if (!r.statusMessage) return null
  const tone = r.status === 'error' ? 'border-amber-200 bg-amber-50 text-amber-950' : 'border-sky-200 bg-sky-50 text-sky-950'
  return <div className={cx('mb-4 flex gap-2 rounded-lg border px-3 py-2 text-sm', tone)}><Info className="mt-0.5 size-4 shrink-0" /><span>{r.statusMessage}</span></div>
}

/** Arazi sayfasındaki "Tarla sağlığı" sekmesi: uydu tespitleri, harita, göstergeler, sezon grafiği. */
export function FieldHealthPanel({ field: f }) {
  const { user } = useAuth()
  const sat = useLoad(() => satelliteApi.byField(f.id), [f.id])
  const [layer, setLayer] = useState('ndvi')
  const r = sat.data
  const prev = r ? previousPoint(r.series) : null
  const flagged = new Set((r?.findings ?? []).filter((x) => x.severity !== 'Bilgi').map((x) => x.index))

  return (
    <div>
      {r?.latest && <p className="mb-3 text-sm text-zinc-500">Son uydu görüntüsü: {longDate(r.latest.date)}, Sentinel-2</p>}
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
          {r.latest && <ScoreCard r={r} />}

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

/** Eski bağlantılar (/arazi/:id/saglik) arazi sayfasının Tarla sağlığı sekmesine gider. */
export default function FieldHealthRedirect() {
  const { id } = useParams()
  return <Navigate to={`/arazi/${id}?sekme=saglik`} replace />
}
