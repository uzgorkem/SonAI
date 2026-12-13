// Mühendis: Saha takip / Uygulamalar. 1) Çiftçi seç (aramalı) 2) Arazi seç 3) Uygulama geçmişi, Görüldü/Onayla ve not.
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronDown, ListChecks, Map, Search, Users, X } from 'lucide-react'
import { fieldsApi, usersApi } from '../../api/services'
import { fmtNum } from '../../constants'
import ActivityTimeline from '../../components/ActivityTimeline'
import { Card, Empty, ErrorBox, PageTitle, Spinner, cx, useLoad, useToast } from '../../components/ui'

const fold = (s) => (s ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i')

function FarmerPicker({ farmers, value, onChange }) {
  const [open, setOpen] = useState(!value)
  const [q, setQ] = useState('')
  const sel = farmers.find((f) => f.id === value)
  const list = useMemo(() => farmers.filter((f) => !q || fold(`${f.fullName} ${f.district} ${f.village}`).includes(fold(q))), [farmers, q])
  if (!open && sel) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-zinc-300 bg-white px-4 text-left">
        <span className="min-w-0 flex-1"><span className="block truncate text-lg font-bold">{sel.fullName}</span><span className="block truncate text-sm text-zinc-700">{[sel.district, sel.village].filter(Boolean).join(' · ')}</span></span>
        <span className="text-sm font-semibold text-forest-800">Değiştir</span><ChevronDown className="size-5 text-zinc-600" />
      </button>
    )
  }
  return (
    <div className="rounded-xl border-2 border-zinc-300 bg-white">
      <label className="flex items-center gap-2 border-b border-zinc-200 px-3">
        <Search className="size-5 text-zinc-600" />
        <input autoFocus={!!sel} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Çiftçi adı veya köy ara" aria-label="Çiftçi ara" className="h-12 flex-1 bg-transparent text-base outline-none" />
        {sel && <button type="button" onClick={() => setOpen(false)} aria-label="Kapat" className="p-2"><X className="size-5" /></button>}
      </label>
      <ul className="max-h-72 overflow-y-auto">
        {list.length === 0 && <li className="px-4 py-3 text-base text-zinc-600">Eşleşen çiftçi yok</li>}
        {list.map((f) => (
          <li key={f.id}>
            <button type="button" onClick={() => { onChange(f.id); setOpen(false); setQ('') }}
              className={cx('flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-zinc-50', f.id === value && 'bg-forest-50')}>
              <span className="min-w-0 flex-1"><span className="block truncate text-base font-bold">{f.fullName}</span><span className="block truncate text-sm text-zinc-700">{[f.district, f.village].filter(Boolean).join(' · ')}</span></span>
              <span className="shrink-0 text-sm text-zinc-700">{f.fieldCount ?? ''}{f.fieldCount != null && ' arazi'}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Applications() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const fieldId = Number(params.get('arazi')) || null
  const farmers = useLoad(usersApi.farmers)
  const fields = useLoad(fieldsApi.list)
  // Özetten yalnızca arazi ile gelinirse çiftçi araziden bulunur.
  const farmerId = Number(params.get('ciftci')) || (fields.data ?? []).find((f) => f.id === fieldId)?.userId || null
  const mine = (fields.data ?? []).filter((f) => f.userId === farmerId)
  const acts = useLoad(() => (fieldId ? fieldsApi.activities(fieldId) : Promise.resolve(null)), [fieldId])
  const field = mine.find((f) => f.id === fieldId)
  const go = (c, a) => setParams({ ...(c ? { ciftci: c } : {}), ...(a ? { arazi: a } : {}) }, { replace: true })

  const review = async (a, status, note) => {
    try { const r = await fieldsApi.reviewActivity(a.id, status, note); toast(r.message); acts.reload() } catch (e) { toast(e.message, 'error') }
  }

  return (
    <div>
      <PageTitle title="Uygulamalar" sub="Çiftçinizi ve arazisini seçin; yapılan ilaç, gübre ve diğer uygulamaları görün, onaylayın." />
      <ErrorBox error={farmers.error || fields.error} />
      {farmers.loading || fields.loading ? <Spinner /> : farmers.data?.length === 0 ? (
        <Empty icon={Users} title="Henüz bağlı çiftçiniz yok">Takip isteklerini <Link to="/ciftcilerim" className="font-medium text-forest-800 underline">Çiftçilerim</Link> sayfasından onaylayın.</Empty>
      ) : (
        <div className="space-y-5">
          <section>
            <p className="mb-2 text-base font-bold">1. Çiftçi</p>
            <FarmerPicker farmers={farmers.data ?? []} value={farmerId} onChange={(id) => go(id, null)} />
          </section>

          {farmerId && (
            <section>
              <p className="mb-2 text-base font-bold">2. Arazi</p>
              {mine.length === 0 ? <p className="text-base text-zinc-700">Bu çiftçinin kayıtlı arazisi yok.</p> : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {mine.map((f) => (
                    <button key={f.id} type="button" onClick={() => go(farmerId, f.id)} aria-pressed={f.id === fieldId}
                      className={cx('flex min-h-16 items-center gap-3 rounded-xl px-4 py-2 text-left ring-2', f.id === fieldId ? 'bg-forest-800 text-white ring-forest-800' : 'bg-white ring-zinc-300 hover:ring-zinc-500')}>
                      <Map className="size-6 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-bold">{f.name}</span>
                        <span className={cx('block truncate text-sm', f.id === fieldId ? 'text-forest-100' : 'text-zinc-700')}>{[f.crop, `${fmtNum(f.areaDecare, 1)} dönüm`, `${f.activityCount ?? 0} uygulama`].filter(Boolean).join(' · ')}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {field && (
            <section>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-base font-bold">3. {field.name} · uygulama geçmişi</p>
                <Link to={`/arazi/${field.id}`} className="text-sm font-semibold text-forest-800 underline">Arazi sayfası</Link>
              </div>
              {acts.loading ? <Spinner /> : <ErrorBox error={acts.error} />}
              {acts.data && <ActivityTimeline items={acts.data} onReview={review} emptyText="Bu araziye henüz uygulama kaydedilmemiş" />}
            </section>
          )}
          {farmerId && !field && mine.length > 0 && (
            <Card className="flex items-center gap-3 text-base text-zinc-700"><ListChecks className="size-6 text-forest-800" />Uygulamaları görmek için bir arazi seçin.</Card>
          )}
        </div>
      )}
    </div>
  )
}
