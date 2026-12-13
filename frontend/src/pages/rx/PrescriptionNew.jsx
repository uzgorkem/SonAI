import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { fieldsApi, prescriptionsApi, productsApi, templatesApi, guideApi } from '../../api/services'
import { PRODUCT_TYPE, addDays, fmtNum, today } from '../../constants'
import { Button, Card, Input, PageTitle, SectionTitle, Select, Spinner, Textarea, useLoad, useToast } from '../../components/ui'
import { DemoDataNote, IssueList } from '../../components/RxBits'
import { LOC } from '../../i18n/core'

const same = (a, b) => (a ?? '').toLocaleLowerCase(LOC()) === (b ?? '').toLocaleLowerCase(LOC())

/** Mühendis: reçete yaz. Ruhsat, doz, stok ve direnç rotasyonu her değişiklikte sunucuda kontrol edilir. */
export default function PrescriptionNew() {
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const fields = useLoad(fieldsApi.list)
  const products = useLoad(() => productsApi.list())
  const templates = useLoad(() => templatesApi.list())
  const [rx, setRx] = useState({ fieldId: params.get('arazi') || '', target: '', areaDecare: '', validFrom: today(), validUntil: addDays(10), note: '', templateId: null })
  const [items, setItems] = useState([])
  const [check, setCheck] = useState(null)
  const [busy, setBusy] = useState(null)
  const field = fields.data?.find((f) => f.id === +rx.fieldId)
  // Önce çiftçi seçilir, parsel listesi o çiftçinin arazileriyle sınırlanır.
  const [farmerId, setFarmerId] = useState(params.get('ciftci') || '')
  const farmers = useMemo(() => {
    const m = new Map()
    fields.data?.forEach((f) => m.set(f.userId, { id: f.userId, name: f.farmerName, count: (m.get(f.userId)?.count ?? 0) + 1 }))
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, 'tr'))
  }, [fields.data])
  const selFarmer = farmerId || (field ? String(field.userId) : '')
  const farmerFields = fields.data?.filter((f) => String(f.userId) === selFarmer) ?? []
  const onFarmer = (e) => {
    setFarmerId(e.target.value)
    const own = fields.data.filter((f) => String(f.userId) === e.target.value)
    const f = own.length === 1 ? own[0] : null
    setRx({ ...rx, fieldId: f ? String(f.id) : '', areaDecare: f ? f.areaDecare : '', target: '' })
  }
  const guide = useLoad(() => (field ? guideApi.list(field.crop) : Promise.resolve([])), [field?.crop])

  const set = (k) => (e) => setRx({ ...rx, [k]: e.target.value })
  const onField = (e) => {
    const f = fields.data.find((x) => x.id === +e.target.value)
    setRx({ ...rx, fieldId: e.target.value, areaDecare: f ? f.areaDecare : '', target: '' })
  }
  const applyTemplate = (t) => {
    setRx((r) => ({ ...r, target: t.target || '', note: t.note || '', validUntil: addDays(t.validDays, r.validFrom), templateId: t.id }))
    setItems(t.items.map((i) => ({ productId: i.productId, dosePerDecare: i.dosePerDecare })))
  }
  useEffect(() => {
    const id = +params.get('sablon')
    const t = templates.data?.find((x) => x.id === id)
    if (t) applyTemplate(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates.data])

  const dto = (approve) => ({ ...rx, fieldId: +rx.fieldId, areaDecare: +rx.areaDecare, target: rx.target || null, items: items.filter((i) => i.productId).map((i) => ({ productId: +i.productId, dosePerDecare: +i.dosePerDecare })), approve })

  // Canlı kontrol
  const key = JSON.stringify([rx, items])
  useEffect(() => {
    if (!rx.fieldId || !items.some((i) => i.productId && +i.dosePerDecare > 0)) { setCheck(null); return }
    const t = setTimeout(() => prescriptionsApi.check(dto(false)).then(setCheck).catch(() => setCheck(null)), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const regFor = (p) => p && field && (p.registrations.find((r) => same(r.crop, field.crop) && (p.type !== 'Ilac' || same(r.target, rx.target))) ?? (p.type !== 'Ilac' ? p.registrations.find((r) => same(r.crop, field.crop)) : null))
  const grouped = useMemo(() => {
    const g = { Ilac: [], Gubre: [], Tohum: [] }
    products.data?.forEach((p) => g[p.type].push(p))
    return g
  }, [products.data])
  const targets = useMemo(() => {
    if (!field || !products.data) return []
    const s = new Set(guide.data?.map((g) => g.name) ?? [])
    products.data.forEach((p) => p.type === 'Ilac' && p.registrations.forEach((r) => same(r.crop, field.crop) && r.target && s.add(r.target)))
    return [...s].sort((a, b) => a.localeCompare(b, 'tr'))
  }, [field, products.data, guide.data])

  const save = async (approve) => {
    setBusy(approve ? 'approve' : 'draft')
    try { const r = await prescriptionsApi.create(dto(approve)); toast(r.message); navigate(`/receteler/${r.data.id}`) }
    catch (e) { toast(e.message, 'error') } finally { setBusy(null) }
  }

  if (fields.loading || products.loading) return <Spinner />
  const fitting = templates.data?.filter((t) => !field || t.crop === field.crop) ?? []

  return (
    <div className="space-y-4">
      <Link to="/receteler" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> Reçeteler</Link>
      <PageTitle title="Yeni reçete" sub="Çiftçi, parsel, hedef ve ürünleri seçin. Kontroller anında yapılır." />

      <Card className="space-y-3">
        <Select label="Çiftçi" value={selFarmer} onChange={onFarmer} required>
          <option value="">Seçin…</option>
          {farmers.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.count} arazi)</option>)}
        </Select>
        <Select label="Parsel" value={rx.fieldId} onChange={onField} required disabled={!selFarmer}>
          <option value="">{selFarmer ? 'Seçin…' : 'Önce çiftçi seçin'}</option>
          {farmerFields.map((f) => <option key={f.id} value={f.id}>{f.name} · {f.crop} ({fmtNum(f.areaDecare, 1)} da)</option>)}
        </Select>
        {field && fitting.length > 0 && (
          <div>
            <p className="mb-1.5 text-sm font-medium text-zinc-700">Şablondan başla</p>
            <div className="flex flex-wrap gap-2">{fitting.map((t) => (
              <button key={t.id} type="button" onClick={() => applyTemplate(t)} className={`h-9 rounded-full border px-3 text-sm ${rx.templateId === t.id ? 'border-forest-800 bg-forest-50 text-forest-900' : 'border-zinc-300 hover:bg-zinc-50'}`}>{t.name}</button>
            ))}</div>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-zinc-700">Hedef <span className="font-normal text-zinc-500">(zararlı, hastalık, ot)</span></span>
            <input list="rx-targets" value={rx.target} onChange={set('target')} placeholder={field ? 'Seçin veya yazın' : 'Önce parsel seçin'} className="h-12 w-full rounded-lg border border-zinc-300 px-3 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100" />
            <datalist id="rx-targets">{targets.map((t) => <option key={t} value={t} />)}</datalist>
          </label>
          <Input label="Uygulama alanı" hint={field ? `(en çok ${fmtNum(field.areaDecare, 1)} da)` : '(da)'} type="number" step="0.1" min="0" value={rx.areaDecare} onChange={set('areaDecare')} />
          <Input label="Geçerlilik başlangıcı" type="date" value={rx.validFrom} onChange={set('validFrom')} />
          <Input label="Geçerlilik bitişi" type="date" value={rx.validUntil} onChange={set('validUntil')} />
        </div>
      </Card>

      <SectionTitle action={<Button size="sm" variant="outline" type="button" onClick={() => setItems([...items, { productId: '', dosePerDecare: '' }])}><Plus className="size-4" />Ürün ekle</Button>}>Ürünler ve dozlar</SectionTitle>
      {items.length === 0 && <p className="text-sm text-zinc-500">Henüz ürün yok. İlaç, gübre veya tohum ekleyin.</p>}
      {items.map((it, k) => {
        const p = products.data.find((x) => x.id === +it.productId)
        const reg = regFor(p)
        const total = +it.dosePerDecare * +rx.areaDecare
        return (
          <Card key={k} className="space-y-2">
            <div className="flex items-end gap-2">
              <Select className="flex-1" label={`Ürün ${k + 1}`} value={it.productId} onChange={(e) => setItems(items.map((x, i) => (i === k ? { ...x, productId: e.target.value } : x)))}>
                <option value="">Seçin…</option>
                {Object.entries(grouped).map(([type, list]) => <optgroup key={type} label={PRODUCT_TYPE[type]}>{list.map((x) => <option key={x.id} value={x.id}>{x.name}{x.activeIngredient ? ` (${x.modeOfActionGroup ?? ''})` : ''}</option>)}</optgroup>)}
              </Select>
              <Input className="w-32" label={`Doz ${p ? `${p.unit}/da` : ''}`} type="number" step="0.1" min="0" value={it.dosePerDecare} onChange={(e) => setItems(items.map((x, i) => (i === k ? { ...x, dosePerDecare: e.target.value } : x)))} />
              <button type="button" onClick={() => setItems(items.filter((_, i) => i !== k))} className="mb-1 grid size-10 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-red-700" aria-label="Ürünü çıkar"><Trash2 className="size-4" /></button>
            </div>
            {p && (
              <p className="text-xs text-zinc-500">
                {reg ? <>Ruhsatlı doz {fmtNum(reg.minDosePerDecare, 2)}–{fmtNum(reg.maxDosePerDecare, 2)} {p.unit}/da{reg.phiDays ? ` · PHI ${reg.phiDays} gün` : ''}</> : p.type === 'Ilac' ? 'Bu bitki/hedef için ruhsat bulunamadı' : 'Önerilen doz bilgisi yok'}
                {total > 0 && <> · Toplam {fmtNum(total, 2)} {p.unit}</>}
              </p>
            )}
          </Card>
        )
      })}

      {check && (
        <div className="space-y-2">
          <SectionTitle>Kontrol sonucu</SectionTitle>
          {check.issues.length ? <IssueList issues={check.issues} /> : <p className="rounded-lg border border-forest-100 bg-forest-50 px-3 py-2 text-sm text-forest-900">Ruhsat, doz, stok ve rotasyon kontrollerinde sorun yok.</p>}
        </div>
      )}
      <Textarea label="Not / uygulama talimatı" value={rx.note} onChange={set('note')} placeholder="Örn. Sabah erken, rüzgarsız havada uygulayın." />
      <DemoDataNote />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" loading={busy === 'draft'} disabled={!rx.fieldId || !items.length} onClick={() => save(false)}>Taslak kaydet</Button>
        <Button size="lg" loading={busy === 'approve'} disabled={!check?.canApprove} onClick={() => save(true)}>Onayla</Button>
      </div>
    </div>
  )
}
