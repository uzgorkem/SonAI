import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { productsApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { CROPS, PRODUCT_TYPE, PRODUCT_UNITS, fmtNum } from '../../constants'
import { Button, Card, Empty, Input, PageTitle, Select, Sheet, Spinner, Tabs, cx, useLoad, useToast } from '../../components/ui'
import { DemoDataNote } from '../../components/RxBits'

const CATEGORIES = { Ilac: ['İnsektisit', 'Fungisit', 'Herbisit', 'Akarisit', 'Fungisit / Bakterisit'], Gubre: ['Azotlu', 'Fosforlu', 'Potaslı', 'Kompoze', 'Organik', 'Yaprak gübresi'], Tohum: ['Sertifikalı', 'Hibrit', 'Hibrit fide', 'Yerel'] }
const blank = (type) => ({ name: '', type, category: '', manufacturer: '', unit: type === 'Ilac' ? 'ml' : 'kg', isActive: true, activeIngredient: '', modeOfActionGroup: '', nitrogenPercent: '', phosphorusPercent: '', potassiumPercent: '', crop: '', variety: '', registrations: [] })

function ProductForm({ initial, onSaved }) {
  const toast = useToast()
  const [p, setP] = useState(initial)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setReg = (i, k, v) => setP({ ...p, registrations: p.registrations.map((r, j) => (j === i ? { ...r, [k]: v } : r)) })
  const isIlac = p.type === 'Ilac'
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    const n = (v) => (v === '' || v == null ? null : +v)
    const dto = { ...p, nitrogenPercent: n(p.nitrogenPercent), phosphorusPercent: n(p.phosphorusPercent), potassiumPercent: n(p.potassiumPercent),
      registrations: p.registrations.map((r) => ({ crop: r.crop, target: r.target || null, minDosePerDecare: +r.minDosePerDecare, maxDosePerDecare: +r.maxDosePerDecare, phiDays: +r.phiDays || 0 })) }
    try { const r = p.id ? await productsApi.update(p.id, dto) : await productsApi.create(dto); toast(r.message); onSaved() }
    catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  return (
    <form className="space-y-3" onSubmit={submit}>
      {!p.id && (
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(PRODUCT_TYPE).map(([k, v]) => (
            <button type="button" key={k} onClick={() => setP({ ...blank(k), name: p.name })} className={cx('h-11 rounded-lg border text-sm font-medium', p.type === k ? 'border-forest-800 bg-forest-800 text-white' : 'border-zinc-300')}>{v}</button>
          ))}
        </div>
      )}
      <Input label="Ürün adı" required value={p.name} onChange={set('name')} placeholder={isIlac ? 'Örn. Deltametrin 25 EC' : p.type === 'Gubre' ? 'Örn. Üre %46' : 'Örn. Bezostaja-1'} />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Kategori" value={p.category ?? ''} onChange={set('category')}><option value="">—</option>{CATEGORIES[p.type].map((c) => <option key={c}>{c}</option>)}</Select>
        <Select label="Doz birimi" value={p.unit} onChange={set('unit')}>{PRODUCT_UNITS.map((u) => <option key={u}>{u}</option>)}</Select>
      </div>
      <Input label="Üretici / firma" value={p.manufacturer ?? ''} onChange={set('manufacturer')} />
      {isIlac && (
        <div className="grid grid-cols-2 gap-3">
          <Input label="Etken madde" required value={p.activeIngredient ?? ''} onChange={set('activeIngredient')} />
          <Input label="Etki grubu" hint="(IRAC/FRAC/HRAC)" value={p.modeOfActionGroup ?? ''} onChange={set('modeOfActionGroup')} placeholder="Örn. IRAC 3A" />
        </div>
      )}
      {p.type === 'Gubre' && (
        <div className="grid grid-cols-3 gap-3">
          <Input label="N %" type="number" step="0.1" min="0" value={p.nitrogenPercent ?? ''} onChange={set('nitrogenPercent')} />
          <Input label="P₂O₅ %" type="number" step="0.1" min="0" value={p.phosphorusPercent ?? ''} onChange={set('phosphorusPercent')} />
          <Input label="K₂O %" type="number" step="0.1" min="0" value={p.potassiumPercent ?? ''} onChange={set('potassiumPercent')} />
        </div>
      )}
      {p.type === 'Tohum' && (
        <div className="grid grid-cols-2 gap-3">
          <Select label="Bitki" required value={p.crop ?? ''} onChange={set('crop')}><option value="">Seçin…</option>{CROPS.map((c) => <option key={c}>{c}</option>)}</Select>
          <Input label="Çeşit" value={p.variety ?? ''} onChange={set('variety')} />
        </div>
      )}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-sm font-medium text-zinc-700">{isIlac ? 'Ruhsatlı kullanımlar' : 'Önerilen bitkiler ve doz'}</span>
          <button type="button" className="text-sm font-medium text-forest-800" onClick={() => setP({ ...p, registrations: [...p.registrations, { crop: p.crop || '', target: '', minDosePerDecare: '', maxDosePerDecare: '', phiDays: 0 }] })}>+ Satır ekle</button>
        </div>
        <div className="space-y-2">
          {p.registrations.map((r, i) => (
            <div key={i} className="grid grid-cols-6 items-end gap-2 rounded-lg border border-zinc-200 p-2">
              <Select className="col-span-3" label="Bitki" value={r.crop} onChange={(e) => setReg(i, 'crop', e.target.value)}><option value="">—</option>{CROPS.map((c) => <option key={c}>{c}</option>)}</Select>
              {isIlac ? <Input className="col-span-3" label="Hedef" value={r.target ?? ''} onChange={(e) => setReg(i, 'target', e.target.value)} /> : <div className="col-span-3" />}
              <Input className="col-span-2" label={`Min ${p.unit}/da`} type="number" step="0.01" min="0" value={r.minDosePerDecare} onChange={(e) => setReg(i, 'minDosePerDecare', e.target.value)} />
              <Input className="col-span-2" label={`Maks ${p.unit}/da`} type="number" step="0.01" min="0" value={r.maxDosePerDecare} onChange={(e) => setReg(i, 'maxDosePerDecare', e.target.value)} />
              {isIlac ? <Input className="col-span-1" label="PHI" type="number" min="0" value={r.phiDays} onChange={(e) => setReg(i, 'phiDays', e.target.value)} /> : <div className="col-span-1" />}
              <button type="button" onClick={() => setP({ ...p, registrations: p.registrations.filter((_, j) => j !== i) })} className="col-span-1 grid h-12 place-items-center text-zinc-400 hover:text-red-700" aria-label="Satırı sil"><Trash2 className="size-4" /></button>
            </div>
          ))}
        </div>
      </div>
      {p.id && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.isActive} onChange={set('isActive')} className="size-4" />Aktif (reçetede seçilebilir)</label>}
      <Button className="w-full" size="lg" loading={busy}>{p.id ? 'Kaydet' : 'Kataloğa ekle'}</Button>
    </form>
  )
}

/** Girdi kataloğu: ilaç, gübre ve tohum eklenir, düzenlenir, çıkarılır. Reçete ve depo buradan beslenir. */
export default function Catalog() {
  const { isEngineer } = useAuth()
  const toast = useToast()
  const [type, setType] = useState('Ilac')
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const list = useLoad(() => productsApi.list(type, showInactive), [type, showInactive])
  const remove = async (p) => {
    if (confirmId !== p.id) { setConfirmId(p.id); return }
    setConfirmId(null)
    try { const r = await productsApi.remove(p.id); toast(r.message); list.reload() } catch (e) { toast(e.message, 'error') }
  }
  const spec = (p) => p.type === 'Ilac' ? [p.activeIngredient, p.modeOfActionGroup].filter(Boolean).join(' · ')
    : p.type === 'Gubre' ? `${fmtNum(p.nitrogenPercent, 1)}-${fmtNum(p.phosphorusPercent, 1)}-${fmtNum(p.potassiumPercent, 1)}` : [p.crop, p.variety].filter(Boolean).join(' · ')

  return (
    <div>
      <PageTitle title="Ürün kataloğu" sub="İlaç, gübre ve tohumlar. Reçeteler ve depo bu listeden beslenir."
        action={isEngineer && <Button size="sm" onClick={() => setEditing(blank(type))}><Plus className="size-4" />Ürün ekle</Button>} />
      <Tabs value={type} onChange={setType} tabs={Object.entries(PRODUCT_TYPE).map(([value, label]) => ({ value, label }))} />
      <label className="mb-3 flex items-center gap-2 text-sm text-zinc-600"><input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} className="size-4" />Pasif ürünleri göster</label>
      {list.loading ? <Spinner /> : !list.data?.length ? <Empty title="Bu türde ürün yok" /> : (
        <Card className="divide-y divide-zinc-200 p-0">
          {list.data.map((p) => (
            <div key={p.id} className={cx('flex items-start gap-3 px-4 py-3', !p.isActive && 'opacity-50')}>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{p.name}{!p.isActive && <span className="ml-2 text-xs font-normal text-zinc-500">pasif</span>}</p>
                <p className="text-sm text-zinc-600">{[p.category, spec(p), p.unit + '/da'].filter(Boolean).join(' · ')}</p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {p.registrations.map((r) => `${r.crop}${r.target ? ` – ${r.target}` : ''} ${fmtNum(r.minDosePerDecare, 2)}-${fmtNum(r.maxDosePerDecare, 2)}${r.phiDays ? ` (PHI ${r.phiDays} g)` : ''}`).join(' · ') || 'Kullanım bilgisi yok'}
                </p>
                {p.usageCount > 0 && <p className="mt-0.5 text-xs text-zinc-500">{p.usageCount} reçetede kullanıldı</p>}
              </div>
              {isEngineer && (
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => setEditing({ ...p, registrations: p.registrations.map((r) => ({ ...r })) })} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100" aria-label="Düzenle"><Pencil className="size-4" /></button>
                  {confirmId === p.id
                    ? <button onClick={() => remove(p)} className="h-9 rounded-lg bg-red-700 px-3 text-sm font-medium text-white">Çıkar</button>
                    : <button onClick={() => remove(p)} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-red-700" aria-label="Çıkar"><Trash2 className="size-4" /></button>}
                </div>
              )}
            </div>
          ))}
        </Card>
      )}
      <div className="mt-3"><DemoDataNote /></div>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Ürünü düzenle' : `Yeni ${PRODUCT_TYPE[editing?.type] ?? ''}`.toLocaleLowerCase('tr-TR').replace(/^y/, 'Y')}>
        {editing && <ProductForm key={editing.id ?? editing.type} initial={editing} onSaved={() => { setEditing(null); list.reload() }} />}
      </Sheet>
    </div>
  )
}
