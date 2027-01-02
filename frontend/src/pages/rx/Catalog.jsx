import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ingredientsApi, productsApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { CROPS, FERT_FORMS, FERT_ORIGINS, INGREDIENT_UNITS, PRODUCT_TYPE, PRODUCT_UNITS, fmtNum } from '../../constants'
import { Button, Card, Empty, Input, PageTitle, Select, Sheet, Spinner, Tabs, Textarea, cx, useLoad, useToast } from '../../components/ui'
import { DemoDataNote } from '../../components/RxBits'
import { LOC } from '../../i18n/core'

const CATEGORIES = { Ilac: ['İnsektisit', 'Fungisit', 'Herbisit', 'Akarisit', 'Fungisit / Bakterisit'], Gubre: ['Azotlu', 'Fosforlu', 'Potaslı', 'Kompoze', 'Organik', 'Yaprak gübresi'], Tohum: ['Sertifikalı', 'Hibrit', 'Hibrit fide', 'Yerel'] }
const blank = (type) => ({ name: '', type, category: '', manufacturer: '', unit: type === 'Ilac' ? 'ml' : 'kg', isActive: true, nitrogenPercent: '', phosphorusPercent: '', potassiumPercent: '', crop: '', variety: '', registrations: [],
  origin: type === 'Gubre' ? 'Kimyasal' : null, physicalForm: type === 'Gubre' ? 'Katı' : null, dosageNotes: '', ingredients: type === 'Ilac' ? [{ activeIngredientId: '', amount: '', unit: 'g/L' }] : [] })

function ProductForm({ initial, onSaved, library }) {
  const toast = useToast()
  const [p, setP] = useState(initial)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setIng = (i, k, v) => setP({ ...p, ingredients: p.ingredients.map((r, j) => (j === i ? { ...r, [k]: v } : r)) })
  const setReg = (i, k, v) => setP({ ...p, registrations: p.registrations.map((r, j) => (j === i ? { ...r, [k]: v } : r)) })
  const isIlac = p.type === 'Ilac'
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    const n = (v) => (v === '' || v == null ? null : +v)
    if (isIlac && (!p.ingredients.length || p.ingredients.some((i) => !i.activeIngredientId || !(+i.amount > 0)))) { toast('Her etken madde satırında madde ve oran girin.', 'error'); setBusy(false); return }
    if (isIlac && new Set(p.ingredients.map((i) => +i.activeIngredientId)).size !== p.ingredients.length) { toast('Aynı etken madde iki kez eklenemez.', 'error'); setBusy(false); return }
    const dto = { ...p, nitrogenPercent: n(p.nitrogenPercent), phosphorusPercent: n(p.phosphorusPercent), potassiumPercent: n(p.potassiumPercent),
      ingredients: isIlac ? p.ingredients.map((i) => ({ activeIngredientId: +i.activeIngredientId, amount: +i.amount, unit: i.unit })) : [],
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
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-700">Etken maddeler ve oranları</span>
            <button type="button" className="text-sm font-medium text-forest-800" onClick={() => setP({ ...p, ingredients: [...p.ingredients, { activeIngredientId: '', amount: '', unit: 'g/L' }] })}>+ Etken madde</button>
          </div>
          <div className="space-y-2">
            {p.ingredients.map((r, i) => (
              <div key={i} className="flex items-end gap-2">
                <Select className="min-w-0 flex-1" label={i === 0 ? 'Madde' : undefined} value={r.activeIngredientId} onChange={(e) => setIng(i, 'activeIngredientId', e.target.value)} aria-label={`Etken madde ${i + 1}`}>
                  <option value="">Seçin…</option>{library.map((a) => <option key={a.id} value={a.id}>{a.name}{a.modeOfActionGroup ? ` (${a.modeOfActionGroup})` : ''}</option>)}
                </Select>
                <Input className="w-24" label={i === 0 ? 'Oran' : undefined} type="number" step="0.01" min="0" value={r.amount} onChange={(e) => setIng(i, 'amount', e.target.value)} aria-label={`Oran ${i + 1}`} />
                <Select className="w-24" label={i === 0 ? 'Birim' : undefined} value={r.unit} onChange={(e) => setIng(i, 'unit', e.target.value)} aria-label={`Birim ${i + 1}`}>{INGREDIENT_UNITS.map((u) => <option key={u}>{u}</option>)}</Select>
                <button type="button" disabled={p.ingredients.length === 1} onClick={() => setP({ ...p, ingredients: p.ingredients.filter((_, j) => j !== i) })} className="grid h-12 w-9 place-items-center text-zinc-400 hover:text-red-700 disabled:opacity-30" aria-label="Etken maddeyi çıkar"><Trash2 className="size-4" /></button>
              </div>
            ))}
          </div>
          <p className="mt-1 text-xs text-zinc-500">Listede olmayan madde için önce “Etken maddeler” sekmesinden ekleyin. Etki grupları direnç rotasyonu kontrolünde kullanılır.</p>
        </div>
      )}
      {p.type === 'Gubre' && (
        <div className="grid grid-cols-2 gap-3">
          <Select label="Gübre tipi" value={p.origin ?? ''} onChange={set('origin')}>{FERT_ORIGINS.map((o) => <option key={o}>{o}</option>)}</Select>
          <Select label="Form" value={p.physicalForm ?? ''} onChange={set('physicalForm')}>{FERT_FORMS.map((o) => <option key={o}>{o}</option>)}</Select>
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
      <Textarea label="Uygulama dozajı notları" value={p.dosageNotes ?? ''} onChange={set('dosageNotes')} placeholder={p.type === 'Gubre' ? 'Örn. Kardeşlenmede, yağış öncesi 15-20 kg/da' : 'Örn. 100 L suya 50 ml, sabah erken uygulayın'} />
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
  const list = useLoad(() => (type === 'Etken' ? Promise.resolve([]) : productsApi.list(type, showInactive)), [type, showInactive])
  const library = useLoad(ingredientsApi.list)
  const remove = async (p) => {
    if (confirmId !== p.id) { setConfirmId(p.id); return }
    setConfirmId(null)
    try { const r = await productsApi.remove(p.id); toast(r.message); list.reload() } catch (e) { toast(e.message, 'error') }
  }
  const spec = (p) => p.type === 'Ilac' ? (p.ingredients?.length ? p.ingredients.map((i) => `${i.name} ${fmtNum(i.amount, 2)} ${i.unit}`).join(' + ') : p.activeIngredient) + (p.modeOfActionGroup ? ` · ${p.modeOfActionGroup}` : '')
    : p.type === 'Gubre' ? [p.origin, p.physicalForm, `NPK ${fmtNum(p.nitrogenPercent, 1)}-${fmtNum(p.phosphorusPercent, 1)}-${fmtNum(p.potassiumPercent, 1)}`].filter(Boolean).join(' · ') : [p.crop, p.variety].filter(Boolean).join(' · ')

  return (
    <div>
      <PageTitle title="Kütüphane" sub="Zirai ilaç, etken madde, gübre ve tohumlar. Reçeteler ve depo bu listeden beslenir."
        action={isEngineer && type !== 'Etken' && <Button size="sm" onClick={() => setEditing(blank(type))}><Plus className="size-4" />{type === 'Ilac' ? 'İlaç ekle' : type === 'Gubre' ? 'Gübre ekle' : 'Tohum ekle'}</Button>} />
      <Tabs value={type} onChange={setType} tabs={[{ value: 'Ilac', label: 'Zirai ilaç' }, { value: 'Etken', label: 'Etken maddeler' }, { value: 'Gubre', label: 'Gübre' }, { value: 'Tohum', label: 'Tohum' }]} />
      {type === 'Etken' ? <Ingredients library={library} editable={isEngineer} /> : <>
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
                {p.dosageNotes && <p className="mt-0.5 text-xs text-zinc-600">Doz notu: {p.dosageNotes}</p>}
                {p.usageCount > 0 && <p className="mt-0.5 text-xs text-zinc-500">{p.usageCount} reçetede kullanıldı</p>}
              </div>
              {isEngineer && (
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => setEditing({ ...p, registrations: p.registrations.map((r) => ({ ...r })), ingredients: (p.ingredients ?? []).map((i) => ({ activeIngredientId: i.activeIngredientId, amount: i.amount, unit: i.unit })) })} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100" aria-label="Düzenle"><Pencil className="size-4" /></button>
                  {confirmId === p.id
                    ? <button onClick={() => remove(p)} className="h-9 rounded-lg bg-red-700 px-3 text-sm font-medium text-white">Çıkar</button>
                    : <button onClick={() => remove(p)} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-red-700" aria-label="Çıkar"><Trash2 className="size-4" /></button>}
                </div>
              )}
            </div>
          ))}
        </Card>
      )}
      </>}
      <div className="mt-3"><DemoDataNote /></div>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Ürünü düzenle' : `Yeni ${PRODUCT_TYPE[editing?.type] ?? ''}`.toLocaleLowerCase(LOC()).replace(/^y/, 'Y')}>
        {editing && <ProductForm key={editing.id ?? editing.type} initial={editing} library={library.data ?? []} onSaved={() => { setEditing(null); list.reload() }} />}
      </Sheet>
    </div>
  )
}

function Ingredients({ library, editable }) {
  const toast = useToast()
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try { const r = editing.id ? await ingredientsApi.update(editing.id, editing) : await ingredientsApi.create(editing); toast(r.message); setEditing(null); library.reload() }
    catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  const remove = async (a) => {
    if (confirmId !== a.id) { setConfirmId(a.id); return }
    setConfirmId(null)
    try { const r = await ingredientsApi.remove(a.id); toast(r.message); library.reload() } catch (x) { toast(x.message, 'error') }
  }
  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value })
  return (
    <div>
      {editable && <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => setEditing({ name: '', modeOfActionGroup: '', chemicalGroup: '', note: '' })}><Plus className="size-4" />Etken madde ekle</Button></div>}
      {library.loading ? <Spinner /> : !library.data?.length ? <Empty title="Etken madde yok" /> : (
        <Card className="divide-y divide-zinc-200 p-0">
          {library.data.map((a) => (
            <div key={a.id} className="flex items-start gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{a.name}</p>
                <p className="text-sm text-zinc-600">{[a.modeOfActionGroup, a.chemicalGroup].filter(Boolean).join(' · ') || '—'}</p>
                <p className="text-xs text-zinc-500">{a.productCount ? `${a.productCount} ilaçta kullanılıyor` : 'Henüz bir ilaçta kullanılmıyor'}{a.note && ` · ${a.note}`}</p>
              </div>
              {editable && (
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => setEditing({ ...a })} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100" aria-label="Düzenle"><Pencil className="size-4" /></button>
                  {confirmId === a.id
                    ? <button onClick={() => remove(a)} className="h-9 rounded-lg bg-red-700 px-3 text-sm font-medium text-white">Sil</button>
                    : <button onClick={() => remove(a)} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-red-700" aria-label="Sil"><Trash2 className="size-4" /></button>}
                </div>
              )}
            </div>
          ))}
        </Card>
      )}
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Etken maddeyi düzenle' : 'Yeni etken madde'}>
        {editing && (
          <form className="space-y-3" onSubmit={save}>
            <Input label="Etken madde adı" required maxLength={120} value={editing.name} onChange={set('name')} placeholder="Örn. Abamektin" />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Etki grubu" hint="(IRAC/FRAC/HRAC)" value={editing.modeOfActionGroup ?? ''} onChange={set('modeOfActionGroup')} placeholder="Örn. IRAC 6" />
              <Input label="Kimyasal grup" value={editing.chemicalGroup ?? ''} onChange={set('chemicalGroup')} placeholder="Örn. Avermektin" />
            </div>
            <Textarea label="Not" value={editing.note ?? ''} onChange={set('note')} />
            <Button className="w-full" size="lg" loading={busy}>Kaydet</Button>
          </form>
        )}
      </Sheet>
    </div>
  )
}
