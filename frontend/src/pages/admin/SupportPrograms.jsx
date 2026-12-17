// Yönetici: destek, hibe ve TARSİM programları. Resmî bir API olmadığı için tarihler buradan güncellenir.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Landmark, Pencil, Plus, Trash2 } from 'lucide-react'
import { supportApi } from '../../api/services'
import { Button, Empty, ErrorBox, Input, PageTitle, Select, Sheet, Spinner, Textarea, cx, useLoad, useToast } from '../../components/ui'
import { fmtDate } from '../../constants'
import { KIND, PHASE } from '../plan/planBits'

const EMPTY = { kind: 'Destek', title: '', institution: 'Tarım ve Orman Bakanlığı', summary: '', amount: '', applyStart: '', applyEnd: '', dateNote: '', crops: '', provinces: '', minAge: '', maxAge: '', requiresCks: false, minDecare: '', howToApply: '', url: '', source: '', isActive: true }
const num = (v) => (v === '' || v == null ? null : +v)

export default function SupportPrograms() {
  const toast = useToast()
  const list = useLoad(() => supportApi.list(null, true))
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const edit = (p) => setForm({ ...EMPTY, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ?? ''])), crops: p.crops.join(', '), provinces: p.provinces.join(', ') })
  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      const dto = { ...form, applyStart: form.applyStart || null, applyEnd: form.applyEnd || null, minAge: num(form.minAge), maxAge: num(form.maxAge), minDecare: num(form.minDecare) }
      const r = form.id ? await supportApi.update(form.id, dto) : await supportApi.create(dto)
      toast(r.message); setForm(null); list.reload()
    } catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  const remove = async () => {
    try { const r = await supportApi.remove(confirm.id); toast(r.message); setConfirm(null); list.reload() } catch (x) { toast(x.message, 'error') }
  }

  return (
    <div>
      <Link to="/" className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> Özet</Link>
      <PageTitle title="Destek, hibe ve sigorta programları" sub="Çiftçiler başvuru tarihlerini ve uygunluklarını buradaki bilgilere göre görür, son günden önce hatırlatılır."
        action={<Button size="sm" onClick={() => setForm(EMPTY)}><Plus className="size-4" />Program ekle</Button>} />
      <ErrorBox error={list.error} />
      {list.loading ? <Spinner /> : !list.data?.length ? <Empty icon={Landmark} title="Henüz program yok" /> : (
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          {list.data.map((p) => {
            const ph = PHASE[p.phase](p)
            return (
              <li key={p.id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={cx('rounded-md px-2 py-0.5 text-xs font-semibold', KIND[p.kind].soft)}>{KIND[p.kind].label}</span>
                    <span className={cx('rounded-md px-2 py-0.5 text-xs font-semibold', ph.cls)}>{ph.label}</span>
                    {!p.isActive && <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs font-semibold text-white">Yayında değil</span>}
                  </div>
                  <p className="mt-1 font-medium">{p.title}</p>
                  <p className="text-xs text-zinc-500">{[p.applyStart && `Başlangıç ${fmtDate(p.applyStart)}`, p.applyEnd && `Bitiş ${fmtDate(p.applyEnd)}`, `Güncelleme ${fmtDate(p.updatedAt)}`].filter(Boolean).join(' · ')}</p>
                </div>
                <button onClick={() => edit(p)} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100" aria-label="Düzenle"><Pencil className="size-4" /></button>
                <button onClick={() => setConfirm(p)} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100" aria-label="Sil"><Trash2 className="size-4" /></button>
              </li>
            )
          })}
        </ul>
      )}

      <Sheet open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Programı düzenle' : 'Program ekle'}>
        {form && (
          <form onSubmit={save} className="space-y-3">
            <Select label="Tür" value={form.kind} onChange={set('kind')}>
              <option value="Destek">Destek</option><option value="Hibe">Hibe</option><option value="Sigorta">Sigorta (TARSİM)</option>
            </Select>
            <Input label="Program adı" required value={form.title} onChange={set('title')} maxLength={200} />
            <Input label="Kurum" value={form.institution} onChange={set('institution')} />
            <Textarea label="Kısa açıklama" value={form.summary} onChange={set('summary')} />
            <Input label="Tutar / oran" hint="(ör. %70 devlet prim desteği)" value={form.amount} onChange={set('amount')} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Başvuru başlangıcı" type="date" value={form.applyStart} onChange={set('applyStart')} />
              <Input label="Son başvuru" type="date" value={form.applyEnd} onChange={set('applyEnd')} />
            </div>
            <Input label="Tarih notu" hint="(tarih belli değilse)" value={form.dateNote} onChange={set('dateNote')} />
            <p className="pt-2 text-sm font-semibold text-zinc-800">Uygunluk şartları (boş = şart yok)</p>
            <Textarea label="Ürünler" hint="(virgülle)" value={form.crops} onChange={set('crops')} placeholder="Buğday, Arpa, Nohut" />
            <Input label="İller" hint="(virgülle)" value={form.provinces} onChange={set('provinces')} placeholder="Ankara, Konya" />
            <div className="grid grid-cols-3 gap-3">
              <Input label="En az yaş" type="number" value={form.minAge} onChange={set('minAge')} />
              <Input label="En çok yaş" type="number" value={form.maxAge} onChange={set('maxAge')} />
              <Input label="En az dönüm" type="number" step="0.1" value={form.minDecare} onChange={set('minDecare')} />
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={form.requiresCks} onChange={set('requiresCks')} />ÇKS kaydı gerekli</label>
            <Textarea label="Nasıl başvurulur?" hint="(her satır bir adım)" rows={4} value={form.howToApply} onChange={set('howToApply')} />
            <Input label="Resmî bağlantı" type="url" value={form.url} onChange={set('url')} placeholder="https://" />
            <Input label="Kaynak" hint="(nereden, ne zaman doğrulandı)" value={form.source} onChange={set('source')} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={form.isActive} onChange={set('isActive')} />Yayında (çiftçiler görür)</label>
            <Button type="submit" className="w-full" loading={busy}>Kaydet</Button>
          </form>
        )}
      </Sheet>
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="Program silinsin mi?">
        <p>“{confirm?.title}” silinecek. Yalnızca gizlemek için “Yayında” işaretini kaldırabilirsiniz.</p>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setConfirm(null)}>Vazgeç</Button><Button variant="danger" className="flex-1" onClick={remove}>Sil</Button></div>
      </Sheet>
    </div>
  )
}
