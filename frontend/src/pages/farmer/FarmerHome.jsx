import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Map, Plus } from 'lucide-react'
import { fieldsApi, satelliteApi } from '../../api/services'
import { Button, Empty, ErrorBox, PageTitle, Spinner, cx, useLoad } from '../../components/ui'
import { FieldThumb, HEALTH, Sparkline } from '../../components/satellite'
import { fmtNum } from '../../constants'
import { LOC } from '../../i18n/core'

const shortDate = (d) => new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })
const SORTS = { problem: 'Önce sorunlu', score: 'Puana göre', name: 'Ada göre' }
const RANK = { Sorun: 0, Dikkat: 1, Iyi: 2, Bos: 3 }

function FieldCard({ f, h }) {
  const level = h?.health?.level
  const meta = HEALTH[level]
  return (
    <div className={cx('flex flex-col overflow-hidden rounded-xl border bg-white', meta?.border ?? 'border-zinc-200')}>
      <Link to={`/arazi/${f.id}`} className="relative block" aria-label={`${f.name} detay`}>
        <FieldThumb boundary={f.boundary} thumb={h?.thumb} ndvi={h?.latest?.ndvi} level={level} />
        {meta && <span className={cx('absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-sm font-semibold shadow-sm', meta.text)}><span className={cx('size-2 rounded-full', meta.dot)} />{meta.label}</span>}
        {h?.latest && <span className="absolute bottom-2 right-2 rounded bg-black/55 px-1.5 py-0.5 text-xs text-white">Uydu · {shortDate(h.latest.date)}</span>}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{f.name}</p>
            <p className="truncate text-sm text-zinc-500">{[f.crop, `${fmtNum(f.areaDecare, 0)} dönüm`, f.village].filter(Boolean).join(' · ')}</p>
          </div>
          {h?.health && level !== 'Bos' && <b className={cx('text-3xl font-bold tabular-nums', meta.text)} title="Uydu puanı (0-100)">{h.health.score}</b>}
        </div>
        <p className="mt-2 text-[15px] text-zinc-800">
          {h?.health ? h.health.sentence : h?.status === 'no_boundary' ? 'Sınır çizilmemiş, uydu analizi yapılamıyor.' : h ? 'Uydu verisi bekleniyor.' : ' '}
        </p>
        {h?.spark?.length > 1 && (
          <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500"><span className="shrink-0">Son 8 hafta</span><Sparkline points={h.spark} color={meta?.stroke} /></div>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-sm text-zinc-500">{h?.health ? (level === 'Bos' ? '—' : `${h.findingCount} tespit`) : `${f.activityCount} uygulama`}</span>
          <Link to={`/arazi/${f.id}`}><Button size="sm">Detay gör <ChevronRight className="size-4" /></Button></Link>
        </div>
      </div>
    </div>
  )
}

export default function FarmerHome() {
  const fields = useLoad(fieldsApi.list)
  const sat = useLoad(satelliteApi.overview)
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('problem')

  const list = fields.data ?? []
  const byId = Object.fromEntries((sat.data?.enabled ? sat.data.items : []).map((i) => [i.fieldId, i]))
  const level = (f) => byId[f.id]?.health?.level
  const counts = { Sorun: 0, Dikkat: 0, Iyi: 0, Bos: 0 }
  list.forEach((f) => { if (counts[level(f)] != null) counts[level(f)]++ })
  const crops = [...new Set(list.map((f) => f.crop))]
  const lastImg = Object.values(byId).map((i) => i.latest?.date).filter(Boolean).sort().at(-1)

  const shown = list
    .filter((f) => filter === 'all' || (filter === 'problem' ? ['Sorun', 'Dikkat'].includes(level(f)) : f.crop === filter))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, 'tr')
      : sort === 'score' ? (byId[a.id]?.health?.score ?? 101) - (byId[b.id]?.health?.score ?? 101)
      : (RANK[level(a)] ?? 4) - (RANK[level(b)] ?? 4) || (byId[a.id]?.health?.score ?? 101) - (byId[b.id]?.health?.score ?? 101))
  const chip = (value, label) => (
    <button key={value} type="button" onClick={() => setFilter(value)}
      className={cx('h-10 shrink-0 rounded-full border px-4 text-sm font-medium', filter === value ? 'border-forest-800 bg-forest-800 text-white' : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50')}>{label}</button>
  )

  return (
    <div>
      <PageTitle title="Arazilerim"
        sub={fields.data ? [`${list.length} arazi`, `${fmtNum(list.reduce((a, f) => a + f.areaDecare, 0))} dönüm`, lastImg && `Son uydu görüntüsü ${shortDate(lastImg)}`].filter(Boolean).join(' · ') : null}
        action={<Button size="sm" variant="outline" onClick={() => navigate('/araziler/yeni')}><Plus className="size-4" />Arazi ekle</Button>} />

      <ErrorBox error={fields.error} />
      {fields.loading ? <Spinner /> : list.length === 0 ? <Empty icon={Map} title="Henüz arazi eklemediniz">“Arazi ekle” ile haritada sınırlarını çizin.</Empty> : (
        <>
          {sat.data?.enabled && (
            <div className="mb-4 grid max-w-xl grid-cols-4 gap-2">
              {Object.entries(counts).map(([k, n]) => (
                <div key={k} className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5">
                  <b className={cx('block text-2xl tabular-nums', n ? HEALTH[k].text : 'text-zinc-400')}>{n}</b>
                  <span className="text-sm text-zinc-600">{HEALTH[k].label}</span>
                </div>
              ))}
            </div>
          )}
          <div className="mb-4 flex items-center gap-2">
            <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
              {chip('all', `Tümü (${list.length})`)}
              {sat.data?.enabled && chip('problem', `Sorunlu (${counts.Sorun + counts.Dikkat})`)}
              {crops.length > 1 && crops.map((c) => chip(c, c))}
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sırala"
              className="h-10 shrink-0 rounded-full border border-zinc-300 bg-white px-3 text-sm">
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>Sırala: {v}</option>)}
            </select>
          </div>
          {shown.length === 0 ? <p className="text-sm text-zinc-500">Bu süzgece uyan arazi yok.</p> : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((f) => <FieldCard key={f.id} f={f} h={byId[f.id]} />)}
            </div>
          )}
        </>
      )}
    </div>
  )
}
