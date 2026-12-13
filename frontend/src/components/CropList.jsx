import { useState } from 'react'
import { Pencil, Plus, Sprout, Trash2 } from 'lucide-react'
import { cropsApi, fieldsApi } from '../api/services'
import { CROPS, fmtDate, today } from '../constants'
import { Button, Card, Empty, Input, Select, Sheet, Spinner, Textarea, cx, useLoad, useToast } from './ui'

function CropForm({ initial, fields, onSaved }) {
  const toast = useToast()
  const [c, setC] = useState(initial)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setC({ ...c, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    if (c.expectedHarvestDate && c.expectedHarvestDate <= c.plantingDate) { toast('Tahmini hasat tarihi ekim tarihinden sonra olmalıdır.', 'error'); return }
    setBusy(true)
    const dto = { fieldId: +c.fieldId, name: c.name.trim(), variety: c.variety || null, plantingDate: c.plantingDate, expectedHarvestDate: c.expectedHarvestDate || null, note: c.note || null }
    try { const r = c.id ? await cropsApi.update(c.id, dto) : await cropsApi.create(dto); toast(r.message); onSaved() }
    catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  return (
    <form className="space-y-3" onSubmit={submit}>
      <Select label="Arazi" required value={c.fieldId} onChange={set('fieldId')}><option value="">Seçin…</option>{fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-zinc-700">Mahsul adı</span>
          <input list="crop-names" required maxLength={60} value={c.name} onChange={set('name')} className="h-12 w-full rounded-lg border border-zinc-300 px-3 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100" />
          <datalist id="crop-names">{CROPS.map((x) => <option key={x} value={x} />)}</datalist>
        </label>
        <Input label="Tür / çeşit" maxLength={80} value={c.variety ?? ''} onChange={set('variety')} placeholder="Örn. Bezostaja-1" />
        <Input label="Ekim tarihi" type="date" required value={c.plantingDate} onChange={set('plantingDate')} />
        <Input label="Tahmini hasat" type="date" min={c.plantingDate} value={c.expectedHarvestDate ?? ''} onChange={set('expectedHarvestDate')} />
      </div>
      <Textarea label="Not" value={c.note ?? ''} onChange={set('note')} />
      <Button className="w-full" size="lg" loading={busy}>{c.id ? 'Kaydet' : 'Mahsul ekle'}</Button>
    </form>
  )
}

/** Mahsul listesi + ekle/düzenle/sil. fieldId verilirse tek arazinin mahsulleri. editable: arazi sahibi çiftçi. */
export default function CropList({ fieldId, editable, onChange }) {
  const toast = useToast()
  const crops = useLoad(() => cropsApi.list(fieldId), [fieldId])
  const fields = useLoad(() => (editable ? fieldsApi.list() : Promise.resolve([])), [editable])
  const [editing, setEditing] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const reload = () => { crops.reload(); onChange?.() }
  const remove = async (c) => {
    if (confirmId !== c.id) { setConfirmId(c.id); return }
    setConfirmId(null)
    try { const r = await cropsApi.remove(c.id); toast(r.message); reload() } catch (e) { toast(e.message, 'error') }
  }
  const status = (c) => {
    const t = today()
    if (c.expectedHarvestDate && c.expectedHarvestDate < t) return ['Hasat dönemi geçti', 'bg-zinc-100 text-zinc-600']
    if (c.plantingDate > t) return ['Planlandı', 'bg-sky-50 text-sky-800']
    return ['Yetişiyor', 'bg-forest-50 text-forest-800']
  }

  return (
    <div>
      {editable && (
        <div className="mb-3 flex justify-end">
          <Button size="sm" onClick={() => setEditing({ fieldId: fieldId ?? '', name: '', variety: '', plantingDate: today(), expectedHarvestDate: '', note: '' })}><Plus className="size-4" />Mahsul ekle</Button>
        </div>
      )}
      {crops.loading ? <Spinner /> : !crops.data?.length ? <Empty icon={Sprout} title="Mahsul kaydı yok" /> : (
        <Card className="divide-y divide-zinc-200 p-0">
          {crops.data.map((c) => {
            const [label, cls] = status(c)
            return (
              <div key={c.id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">{c.name}{c.variety && <span className="font-normal text-zinc-500">· {c.variety}</span>}
                    <span className={cx('rounded-md px-1.5 py-0.5 text-xs font-medium', cls)}>{label}</span>
                    {c.isCurrent && <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 text-xs font-medium text-white">Güncel</span>}</p>
                  <p className="text-sm text-zinc-600">{!fieldId && `${c.fieldName} · `}Ekim {fmtDate(c.plantingDate)} · Hasat {c.expectedHarvestDate ? fmtDate(c.expectedHarvestDate) : '—'}</p>
                  {c.note && <p className="text-sm text-zinc-500">{c.note}</p>}
                </div>
                {editable && (
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => setEditing({ ...c })} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100" aria-label="Düzenle"><Pencil className="size-4" /></button>
                    {confirmId === c.id
                      ? <button onClick={() => remove(c)} className="h-9 rounded-lg bg-red-700 px-3 text-sm font-medium text-white">Sil</button>
                      : <button onClick={() => remove(c)} className="grid size-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-red-700" aria-label="Sil"><Trash2 className="size-4" /></button>}
                  </div>
                )}
              </div>
            )
          })}
        </Card>
      )}
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Mahsulü düzenle' : 'Yeni mahsul'}>
        {editing && <CropForm initial={editing} fields={fields.data ?? []} onSaved={() => { setEditing(null); reload() }} />}
      </Sheet>
    </div>
  )
}
