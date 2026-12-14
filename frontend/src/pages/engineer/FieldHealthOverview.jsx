import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, ChevronRight, Satellite } from 'lucide-react'
import { satelliteApi } from '../../api/services'
import { Card, Empty, ErrorBox, PageTitle, Spinner, cx, useLoad } from '../../components/ui'
import { fmtIdx } from '../../components/satellite'
import { LOC } from '../../i18n/core'

const SEV = {
  Acil: ['ACİL', 'bg-red-50 text-red-700 ring-red-200'],
  Onemli: ['ÖNEMLİ', 'bg-amber-50 text-amber-800 ring-amber-200'],
}
const shortDate = (d) => new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })

/** Mühendis: bağlı çiftçilerin tüm arazileri için uydu durumu. Sorunlu olanlar üstte. */
export default function FieldHealthOverview() {
  const ov = useLoad(satelliteApi.overview)
  const [farmer, setFarmer] = useState('')
  if (ov.loading) return <Spinner label="Uydu verisi yükleniyor…" />
  if (ov.error) return <ErrorBox error={ov.error} />
  const d = ov.data
  if (!d.enabled) return <Card className="text-sm text-zinc-600">Uydu analizi şu an kapalı.</Card>
  const farmers = [...new Map(d.items.map((i) => [i.farmerId, i.farmerName])).entries()]
  const items = d.items.filter((i) => !farmer || i.farmerId === +farmer)
  const problems = d.items.filter((i) => SEV[i.finding?.severity]).length

  return (
    <div>
      <PageTitle title="Tarla sağlığı" sub={`Çiftçilerinizin arazileri · uydu (Sentinel-2), haftalık${problems ? ` · ${problems} arazide düşüş` : ''}`} />
      {d.isDemo && <p className="mb-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950">Örnek veri: Copernicus bağlantısı kurulunca gerçek uydu verisi gelecek.</p>}
      {farmers.length > 1 && (
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {[['', 'Tümü'], ...farmers].map(([id, name]) => (
            <button key={id} type="button" onClick={() => setFarmer(String(id))}
              className={cx('h-9 shrink-0 rounded-full border px-4 text-sm font-medium', String(id) === farmer ? 'border-forest-800 bg-forest-800 text-white' : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50')}>{name}</button>
          ))}
        </div>
      )}
      {items.length === 0 ? <Empty icon={Satellite} title="Arazi yok">Çiftçileriniz arazi ekleyip sınırını çizdiğinde burada görünür.</Empty> : (
        <Card className="divide-y divide-zinc-100 p-0">
          {items.map((i) => {
            const sev = SEV[i.finding?.severity]
            return (
              <Link key={i.fieldId} to={`/arazi/${i.fieldId}?sekme=saglik`} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-50">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{i.fieldName} <span className="font-normal text-zinc-500">· {i.farmerName}</span>
                    {sev && <span className={cx('ml-2 rounded px-1.5 py-0.5 align-middle text-[11px] font-semibold ring-1', sev[1])}>{sev[0]}</span>}</span>
                  <span className="block truncate text-sm text-zinc-600">
                    {i.status === 'no_boundary' ? 'Sınır çizilmemiş, uydu analizi yapılamıyor'
                      : i.status === 'waiting' ? 'Veri bekleniyor'
                      : i.finding ? i.finding.title : 'Belirgin düşüş yok'}
                    <span className="text-zinc-400"> · {i.crop}{i.village ? ` · ${i.village}` : ''}</span>
                  </span>
                </span>
                {i.latest && (
                  <span className="shrink-0 text-right">
                    <span className="block text-xs text-zinc-500">Gelişim · {shortDate(i.latest.date)}</span>
                    <span className="block font-semibold tabular-nums">{fmtIdx(i.latest.ndvi)}</span>
                    {i.ndviChange != null && (
                      <span className={cx('flex items-center justify-end gap-0.5 text-xs tabular-nums', sev ? 'text-red-700' : 'text-zinc-500')}>
                        {i.ndviChange < 0 ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />}{fmtIdx(Math.abs(i.ndviChange))}
                      </span>
                    )}
                  </span>
                )}
                <ChevronRight className="size-4 shrink-0 text-zinc-400" />
              </Link>
            )
          })}
        </Card>
      )}
      <p className="mt-3 text-xs text-zinc-500">Değişim ~2 hafta önceki bulutsuz görüntüye göredir. Yalnızca durum tespiti yapılır.</p>
    </div>
  )
}
