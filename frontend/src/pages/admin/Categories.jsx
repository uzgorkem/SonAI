import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, FolderTree, Pencil, Plus, Trash2 } from 'lucide-react'
import { forumApi } from '../../api/services'
import { Button, Card, Empty, ErrorBox, Input, PageTitle, Select, Sheet, Spinner, Textarea, cx, useLoad, useToast } from '../../components/ui'
import { ICONS, ICON_LABELS } from '../forum/forumBits'

const EMPTY = { name: '', description: '', icon: 'message', sortOrder: 0, isActive: true }

/** Yönetici: forum kategorileri. Konusu olan kategori silinmez, pasife alınır. */
export default function Categories() {
  const toast = useToast()
  const list = useLoad(forumApi.categories)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      const dto = { name: form.name, description: form.description || null, icon: form.icon, sortOrder: +form.sortOrder || 0, isActive: form.isActive }
      const r = form.id ? await forumApi.updateCategory(form.id, dto) : await forumApi.addCategory(dto)
      toast(r.message); setForm(null); list.reload()
    } catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  const remove = async (c) => {
    try { const r = await forumApi.deleteCategory(c.id); toast(r.message); setConfirm(null); list.reload() } catch (x) { toast(x.message, 'error') }
  }

  return (
    <div>
      <Link to="/" className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> Özet</Link>
      <PageTitle title="Forum kategorileri" sub="Çiftçi ve mühendisler konularını bu kategorilerde açar."
        action={<Button size="sm" onClick={() => setForm({ ...EMPTY, sortOrder: (list.data?.length ?? 0) + 1 })}><Plus className="size-4" />Kategori ekle</Button>} />
      <ErrorBox error={list.error} />
      {list.loading ? <Spinner /> : list.data.length === 0 ? <Empty icon={FolderTree} title="Henüz kategori yok" /> : (
        <Card className="overflow-hidden !p-0">
          <ul className="divide-y divide-zinc-100">
            {list.data.map((c) => {
              const I = ICONS[c.icon] ?? FolderTree
              return (
                <li key={c.id} className={cx('flex items-center gap-3 px-4 py-3', !c.isActive && 'opacity-60')}>
                  <span className="w-6 text-center text-xs tabular-nums text-zinc-400">{c.sortOrder}</span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-forest-50 text-forest-800"><I className="size-[18px]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium">{c.name}{!c.isActive && <span className="rounded bg-zinc-100 px-1.5 text-[11px] text-zinc-500">Pasif</span>}</span>
                    <span className="block truncate text-xs text-zinc-500">{c.description || '—'} · {c.topicCount} konu</span>
                  </span>
                  <button onClick={() => setForm({ ...c, description: c.description ?? '' })} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100" aria-label={`${c.name} düzenle`}><Pencil className="size-4" /></button>
                  {confirm === c.id
                    ? <Button size="sm" variant="danger" onClick={() => remove(c)}>{c.topicCount ? 'Pasife al' : 'Sil'}</Button>
                    : <button onClick={() => setConfirm(c.id)} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100" aria-label={`${c.name} sil`}><Trash2 className="size-4" /></button>}
                </li>
              )
            })}
          </ul>
        </Card>
      )}
      <Sheet open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Kategoriyi düzenle' : 'Yeni kategori'}>
        {form && (
          <form onSubmit={save} className="space-y-3">
            <Input label="Ad" value={form.name} onChange={set('name')} maxLength={60} required />
            <Textarea label="Açıklama" hint="(isteğe bağlı)" value={form.description} onChange={set('description')} maxLength={200} rows={2} />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Simge" value={form.icon} onChange={set('icon')}>
                {Object.keys(ICONS).map((k) => <option key={k} value={k}>{ICON_LABELS[k]}</option>)}
              </Select>
              <Input label="Sıra" type="number" value={form.sortOrder} onChange={set('sortOrder')} />
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} className="size-4 accent-forest-700" />Aktif (konu açılabilir)</label>
            <Button className="w-full" size="lg" loading={busy}>{form.id ? 'Kaydet' : 'Ekle'}</Button>
          </form>
        )}
      </Sheet>
    </div>
  )
}
