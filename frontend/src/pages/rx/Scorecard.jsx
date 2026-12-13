import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { complianceApi } from '../../api/services'
import { DEMO } from '../../api/client'
import { fmtDate, fmtDateTime, fmtNum } from '../../constants'
import { Button, ErrorBox, Spinner, useLoad } from '../../components/ui'
import { DemoDataNote, StatusBadge } from '../../components/RxBits'

/** Parsel uygulama karnesi: sezon boyunca reçeteler, uygulamalar, sapmalar, etken madde toplamları. Yazdırılabilir. */
export default function Scorecard() {
  const { id } = useParams()
  const sc = useLoad(() => complianceApi.scorecard(id), [id])
  if (sc.loading) return <Spinner />
  if (sc.error) return <ErrorBox error={sc.error} />
  const { field: f, season, phi, prescriptions, applicationCount, flaggedApplicationCount, activeIngredientTotals } = sc.data
  const apps = prescriptions.flatMap((p) => p.applications.map((a) => ({ ...a, p }))).sort((a, b) => a.appliedAt.localeCompare(b.appliedAt))

  return (
    <div className="space-y-5 print:space-y-3 print:text-[12px]">
      <div className="flex items-center justify-between print:hidden">
        <Link to={`/arazi/${f.id}`} className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> {f.name}</Link>
        <Button size="sm" variant="outline" onClick={() => window.print()} disabled={DEMO} title={DEMO ? 'Önizlemede yazdırma kapalı; lokal uygulamada çalışır.' : undefined}><Printer className="size-4" />Yazdır</Button>
      </div>
      <header className="border-b border-zinc-300 pb-3">
        <p className="text-xs uppercase tracking-wide text-zinc-500">Parsel uygulama karnesi</p>
        <h1 className="text-2xl font-semibold">{f.name}</h1>
        <p className="text-sm text-zinc-600">{f.farmerName} · {f.village} · {f.crop} · {fmtNum(f.areaDecare, 1)} da · Dönem {season}</p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Reçete', prescriptions.length], ['Uygulama', applicationCount], ['İşaretli uygulama', flaggedApplicationCount], ['Hasat', phi.daysLeft > 0 ? `${fmtDate(phi.safeHarvestDate)} sonrası` : 'Serbest']].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-zinc-200 px-3 py-2"><p className="text-xs text-zinc-500">{k}</p><p className="text-lg font-semibold">{v}</p></div>
        ))}
      </section>
      {phi.daysLeft > 0 && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">Hasat bekleme süresi devam ediyor: {phi.daysLeft} gün ({phi.reason}).</p>}

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Reçeteler</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-zinc-500"><tr className="border-b border-zinc-200"><th className="py-1.5 pr-2 font-medium">No</th><th className="py-1.5 pr-2 font-medium">Hedef</th><th className="py-1.5 pr-2 font-medium">Ürünler</th><th className="py-1.5 pr-2 font-medium">Geçerlilik</th><th className="py-1.5 font-medium">Durum</th></tr></thead>
          <tbody className="divide-y divide-zinc-100">
            {prescriptions.map((p) => (
              <tr key={p.id} className="align-top">
                <td className="py-2 pr-2">#{p.id}</td>
                <td className="py-2 pr-2">{p.target || '—'}</td>
                <td className="py-2 pr-2">{p.items.map((i) => `${i.productName} ${fmtNum(i.dosePerDecare, 2)} ${i.unit}/da`).join(', ')}</td>
                <td className="py-2 pr-2 whitespace-nowrap">{fmtDate(p.validFrom)} – {fmtDate(p.validUntil)}</td>
                <td className="py-2"><StatusBadge status={p.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Uygulamalar</h2>
        {!apps.length ? <p className="text-sm text-zinc-500">Bu dönemde uygulama yok.</p> : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-zinc-500"><tr className="border-b border-zinc-200"><th className="py-1.5 pr-2 font-medium">Tarih</th><th className="py-1.5 pr-2 font-medium">Ürün / doz</th><th className="py-1.5 pr-2 font-medium">Alan</th><th className="py-1.5 pr-2 font-medium">Kanıt</th><th className="py-1.5 font-medium">İşaret</th></tr></thead>
            <tbody className="divide-y divide-zinc-100">
              {apps.map((a) => (
                <tr key={a.id} className="align-top">
                  <td className="py-2 pr-2 whitespace-nowrap">{fmtDateTime(a.appliedAt)}</td>
                  <td className="py-2 pr-2">{a.items.map((i) => `${i.productName} ${fmtNum(i.dosePerDecare, 2)} ${i.unit}/da (%${i.deviationPercent > 0 ? '+' : ''}${fmtNum(i.deviationPercent, 1)})`).join(', ')}</td>
                  <td className="py-2 pr-2">{fmtNum(a.areaDecare, 1)} da</td>
                  <td className="py-2 pr-2 text-xs">{a.latitude ? `GPS ${a.gpsInsideField ? '✓' : '✗'}` : 'GPS yok'} · {a.photoUrl ? 'Foto ✓' : 'Foto yok'} · {a.windKmh != null ? `${fmtNum(a.windKmh, 0)} km/sa` : '—'}</td>
                  <td className="py-2 text-xs">{a.flags.filter((x) => x.level !== 'Bilgi').map((x) => x.code).join(', ') || 'Sorunsuz'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Etken madde / ürün toplamları</h2>
        <ul className="max-w-md space-y-1 text-sm">
          {Object.entries(activeIngredientTotals).map(([k, v]) => <li key={k} className="flex justify-between border-b border-zinc-100 py-1"><span>{k.replace(/ \(.*\)$/, '')}</span><span className="font-medium tabular-nums">{fmtNum(v, 1)} {k.match(/\((.*)\)$/)?.[1]}</span></li>)}
        </ul>
      </section>
      <footer className="space-y-1 border-t border-zinc-300 pt-3 text-xs text-zinc-500">
        <p>Oluşturma: {fmtDateTime(new Date().toISOString())} · Hero Bahçem</p>
        <DemoDataNote />
      </footer>
    </div>
  )
}
