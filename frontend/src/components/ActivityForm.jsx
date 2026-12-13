// Uygulama kayıt formu: çiftçinin kolayca doldurması için büyük düğmeler, adım adım.
// Arazi listesi verilirse önce arazi seçilir (ana sayfadan hızlı kayıt); düzenlemede `initial` ile dolu gelir.
import { useMemo, useState } from 'react'
import { productsApi } from '../api/services'
import { ACTIVITY, today } from '../constants'
import { Button, Input, Textarea, cx, useLoad } from './ui'
import PhotoInput from './PhotoInput'

const PRODUCT_TYPE_FOR = { Ilaclama: 'Ilac', Gubreleme: 'Gubre', Ekim: 'Tohum' }
const UNITS = ['kg', 'litre', 'ml', 'g', 'adet', 'kg/dekar', 'litre/dekar', 'ml/dekar']
const yesterday = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10)

const Choice = ({ active, onClick, children, className }) => (
  <button type="button" onClick={onClick} aria-pressed={active}
    className={cx('min-h-12 rounded-xl px-3 text-base font-semibold ring-2 transition', active ? 'bg-forest-800 text-white ring-forest-800' : 'bg-white text-zinc-900 ring-zinc-300 hover:ring-zinc-500', className)}>
    {children}
  </button>
)
const Step = ({ n, title, hint, children }) => (
  <div>
    <p className="mb-2 text-base font-bold text-zinc-900">{n}. {title}{hint && <span className="ml-1 text-sm font-normal text-zinc-600">{hint}</span>}</p>
    {children}
  </div>
)

export default function ActivityForm({ fields, fieldId: presetField, initial, onSubmit, saving, submitLabel = 'Kaydet' }) {
  const [fieldId, setFieldId] = useState(presetField ?? (fields?.length === 1 ? fields[0].id : null))
  const [a, setA] = useState(() => ({
    type: initial?.type ?? null, date: initial?.date ?? today(), product: initial?.product ?? '',
    quantity: initial?.quantity != null ? String(initial.quantity).replace('.', ',') : '', unit: initial?.unit ?? '',
    dose: initial?.dose ?? '', note: initial?.note ?? '', photoUrl: initial?.photoUrl ?? null,
  }))
  const [q, setQ] = useState('')
  const set = (k, v) => setA((x) => ({ ...x, [k]: v }))
  const ptype = PRODUCT_TYPE_FOR[a.type]
  const catalog = useLoad(() => (ptype ? productsApi.list(ptype) : Promise.resolve([])), [ptype])
  const matches = useMemo(() => {
    const s = (q || a.product).trim().toLocaleLowerCase('tr')
    const list = catalog.data ?? []
    return (s ? list.filter((p) => p.name.toLocaleLowerCase("tr").includes(s)) : list).slice(0, 12)
  }, [catalog.data, q, a.product])

  const qty = a.quantity.trim() ? Number(a.quantity.replace(',', '.')) : null
  const qtyBad = qty != null && !(qty > 0)
  const needField = fields && !fieldId
  const ready = !needField && a.type && a.date && !qtyBad && (qty == null || a.unit)
  const submit = (e) => {
    e.preventDefault()
    if (!ready) return
    onSubmit({
      fieldId, type: a.type, date: a.date, product: a.product.trim() || null, quantity: qty, unit: qty != null ? a.unit : null,
      dose: a.dose.trim() || null, note: a.note.trim() || null, photoUrl: a.photoUrl,
    })
  }
  let n = 0
  return (
    <form className="space-y-6" onSubmit={submit}>
      {fields && fields.length > 1 && (
        <Step n={++n} title="Hangi arazi?">
          <div className="grid grid-cols-2 gap-2">
            {fields.map((f) => (
              <Choice key={f.id} active={fieldId === f.id} onClick={() => setFieldId(f.id)} className="py-2 text-left">
                {f.name}<span className={cx('block text-sm font-normal', fieldId === f.id ? 'text-forest-100' : 'text-zinc-600')}>{f.crop || 'Ürün yok'}</span>
              </Choice>
            ))}
          </div>
        </Step>
      )}

      <Step n={++n} title="Ne yaptınız?">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Object.entries(ACTIVITY).map(([k, v]) => (
            <Choice key={k} active={a.type === k} onClick={() => set('type', k)} className="flex items-center gap-2 text-left">
              <span className="size-3.5 shrink-0 rounded-full ring-2 ring-white" style={{ background: v.color }} />{v.label}
            </Choice>
          ))}
        </div>
      </Step>

      {a.type && (
        <Step n={++n} title={ptype ? 'Hangi ilaç / gübre / tohum?' : 'Kullanılan ürün veya malzeme'} hint="(isterseniz)">
          <Input aria-label="Ürün adı" value={a.product} onChange={(e) => { set('product', e.target.value); setQ(e.target.value) }}
            placeholder={a.type === 'Ilaclama' ? 'İlacın adını yazın ya da aşağıdan seçin' : a.type === 'Gubreleme' ? 'Örn. Üre, DAP' : 'Örn. damla sulama, traktör'}
            className="h-12 text-base" />
          {ptype && matches.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {matches.map((p) => (
                <button key={p.id} type="button" onClick={() => { set('product', p.name); setQ(''); if (!a.unit && p.unit) set('unit', p.unit.includes('/') ? p.unit.replace('/da', '/dekar') : p.unit) }}
                  className={cx('rounded-full px-3 py-2 text-sm font-medium ring-1', a.product === p.name ? 'bg-forest-800 text-white ring-forest-800' : 'bg-zinc-50 text-zinc-900 ring-zinc-300')}>
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </Step>
      )}

      {a.type && (
        <Step n={++n} title="Ne kadar?" hint="(isterseniz)">
          <div className="flex gap-2">
            <Input aria-label="Miktar" inputMode="decimal" value={a.quantity} onChange={(e) => set('quantity', e.target.value.replace(/[^\d.,]/g, ''))} placeholder="Örn. 50" className="h-12 w-32 text-lg font-semibold" />
            <div className="flex flex-1 flex-wrap gap-1.5">
              {UNITS.map((u) => <Choice key={u} active={a.unit === u} onClick={() => set('unit', a.unit === u ? '' : u)} className="min-h-10 px-2.5 text-sm">{u}</Choice>)}
            </div>
          </div>
          {qtyBad && <p className="mt-1 text-sm font-medium text-red-700">Miktar sıfırdan büyük bir sayı olmalı.</p>}
          {qty != null && !qtyBad && !a.unit && <p className="mt-1 text-sm font-medium text-amber-800">Birimi seçin (kg, litre…).</p>}
        </Step>
      )}

      <Step n={++n} title="Ne zaman?">
        <div className="flex flex-wrap gap-2">
          <Choice active={a.date === today()} onClick={() => set('date', today())} className="px-5">Bugün</Choice>
          <Choice active={a.date === yesterday()} onClick={() => set('date', yesterday())} className="px-5">Dün</Choice>
          <input type="date" value={a.date} max={today()} onChange={(e) => set('date', e.target.value)} aria-label="Uygulama tarihi" required
            className="h-12 rounded-xl border-2 border-zinc-300 px-3 text-base font-medium" />
        </div>
      </Step>

      <details className="rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200" open={!!(initial?.note || initial?.photoUrl)}>
        <summary className="cursor-pointer text-base font-semibold text-zinc-800">Not veya fotoğraf ekle (isterseniz)</summary>
        <div className="mt-3 space-y-3">
          <Textarea label="Not / açıklama" rows={3} value={a.note} onChange={(e) => set('note', e.target.value)} placeholder="Örn. Rüzgarsız sabah uyguladım." />
          <PhotoInput value={a.photoUrl} onChange={(v) => set('photoUrl', v)} />
        </div>
      </details>

      <div>
        <Button className="h-14 w-full text-lg" loading={saving} disabled={!ready}>{submitLabel}</Button>
        {!ready && <p className="mt-2 text-center text-sm text-zinc-600">{needField ? 'Araziyi seçin.' : !a.type ? 'Ne yaptığınızı seçin.' : 'Eksik bilgiyi tamamlayın.'}</p>}
      </div>
    </form>
  )
}
