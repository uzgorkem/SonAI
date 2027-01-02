import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, ClipboardList, Plus, Trash2 } from 'lucide-react'
import { prescriptionsApi, templatesApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { RX_STATUS, fmtDate, fmtNum } from '../../constants'
import { Button, Card, Empty, ErrorBox, PageTitle, Spinner, Tabs, cx, useLoad, useToast } from '../../components/ui'
import { StatusBadge } from '../../components/RxBits'
import { t } from '../../i18n/core'

function Progress({ value, max }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0
  return <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100"><div className="h-full bg-forest-700" style={{ width: `${pct}%` }} /></div>
}

function RxRow({ p, showFarmer }) {
  const products = p.items.map((i) => i.productName).join(', ')
  return (
    <Link to={`/receteler/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-50">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">#{p.id} · {p.target || 'Gübreleme / ekim'}</span>
          <StatusBadge status={p.status} />
        </div>
        <p className="truncate text-sm text-zinc-600">{products}</p>
        <p className="text-xs text-zinc-500">{p.fieldName} · {p.crop}{showFarmer && ` · ${p.farmerName}`} · {fmtDate(p.validFrom)} – {fmtDate(p.validUntil)}</p>
        {['KismenUygulandi', 'Onaylandi', 'Tamamlandi'].includes(p.status) && (
          <div className="flex items-center gap-2 pt-1"><Progress value={p.appliedAreaDecare} max={p.areaDecare} /><span className="shrink-0 text-xs text-zinc-500">{fmtNum(p.appliedAreaDecare, 1)}/{fmtNum(p.areaDecare, 1)} da</span></div>
        )}
      </div>
      <ChevronRight className="size-4 shrink-0 text-zinc-400" />
    </Link>
  )
}

function Templates() {
  const toast = useToast()
  const list = useLoad(() => templatesApi.list())
  const remove = async (t) => { try { const r = await templatesApi.remove(t.id); toast(r.message); list.reload() } catch (e) { toast(e.message, 'error') } }
  if (list.loading) return <Spinner />
  if (!list.data?.length) return <Empty title="Şablon yok">Bir reçetenin detayından "Şablon olarak kaydet" ile ekleyebilirsiniz.</Empty>
  return (
    <Card className="divide-y divide-zinc-200 p-0">
      {list.data.map((t) => (
        <div key={t.id} className="flex items-start gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-medium">{t.name}</p>
            <p className="text-sm text-zinc-600">{t.crop}{t.target && ` · ${t.target}`} · {t.validDays} gün geçerli</p>
            <p className="text-sm text-zinc-500">{t.items.map((i) => `${i.productName} ${fmtNum(i.dosePerDecare, 2)} ${i.unit}/da`).join(', ')}</p>
          </div>
          <Link to={`/receteler/yeni?sablon=${t.id}`} className="text-sm font-medium text-forest-800">Kullan</Link>
          <button onClick={() => remove(t)} className="text-zinc-400 hover:text-red-700" aria-label="Şablonu sil"><Trash2 className="size-4" /></button>
        </div>
      ))}
    </Card>
  )
}

/** Reçete listesi: mühendis tüm reçeteleri, çiftçi kendine onaylanmış reçeteleri görür. */
export default function Prescriptions() {
  const { isEngineer } = useAuth()
  const [tab, setTab] = useState('list')
  const [status, setStatus] = useState('')
  const list = useLoad(() => prescriptionsApi.list())
  const all = list.data ?? []
  const shown = status ? all.filter((p) => p.status === status) : all
  const count = (s) => all.filter((p) => p.status === s).length
  const statuses = Object.keys(RX_STATUS).filter((s) => (isEngineer || s !== 'Taslak') && count(s) > 0)

  return (
    <div>
      <PageTitle title="Reçeteler" sub={isEngineer ? 'Yazılan reçeteler ve sahadan gelen uygulamalar' : 'Mühendisinizin yazdığı reçeteler. Uygulama yaptıkça bildirin.'}
        action={isEngineer && <Link to="/receteler/yeni"><Button size="sm"><Plus className="size-4" />Yeni reçete</Button></Link>} />
      {isEngineer && <Tabs value={tab} onChange={setTab} tabs={[{ value: 'list', label: 'Reçeteler' }, { value: 'templates', label: 'Şablonlar' }]} />}
      {tab === 'templates' ? <Templates /> : (
        <>
          <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
            {[['', `Tümü (${all.length})`], ...statuses.map((s) => [s, `${t(RX_STATUS[s].label)} (${count(s)})`])].map(([v, l]) => (
              <button key={v} onClick={() => setStatus(v)} className={cx('h-9 shrink-0 rounded-full border px-3 text-sm font-medium', status === v ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-300 text-zinc-700 hover:bg-zinc-50')}>{l}</button>
            ))}
          </div>
          <ErrorBox error={list.error} />
          {list.loading ? <Spinner /> : shown.length ? (
            <Card className="divide-y divide-zinc-200 p-0">{shown.map((p) => <RxRow key={p.id} p={p} showFarmer={isEngineer} />)}</Card>
          ) : <Empty icon={ClipboardList} title="Reçete yok" />}
        </>
      )}
    </div>
  )
}
