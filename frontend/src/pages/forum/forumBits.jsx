import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Bug, CheckCircle2, CloudSun, Droplets, EyeOff, HelpCircle, Leaf, Lock, MessageSquare, MessagesSquare, Pin, Sprout, Store, Tractor, Wheat } from 'lucide-react'
import { forumApi } from '../../api/services'
import { CROPS } from '../../constants'
import { Button, Input, Select, Sheet, Textarea, cx, useToast } from '../../components/ui'
import { LOC } from '../../i18n/core'

export const ICONS = { message: MessagesSquare, wheat: Wheat, bug: Bug, droplets: Droplets, tractor: Tractor, sprout: Sprout, store: Store, cloud: CloudSun, leaf: Leaf, help: HelpCircle }
export const ICON_LABELS = { message: 'Sohbet', wheat: 'Tahıl', bug: 'Zararlı', droplets: 'Sulama', tractor: 'Makine', sprout: 'Fide / toprak', store: 'Pazar', cloud: 'Hava', leaf: 'Yaprak', help: 'Yardım' }

export const ago = (d) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'az önce'
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} gün önce`
  return new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'short', year: 'numeric' })
}

export const RoleTag = ({ role }) => role === 'Engineer'
  ? <span className="inline-flex items-center gap-0.5 rounded bg-forest-50 px-1.5 py-0.5 text-[11px] font-medium text-forest-800"><BadgeCheck className="size-3" />Mühendis</span>
  : role === 'Admin' ? <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[11px] font-medium text-white">Yönetici</span> : null

export function TopicRow({ t, showCategory }) {
  return (
    <Link to={`/topluluk/konu/${t.id}`} className={cx('block px-4 py-3 hover:bg-zinc-50', t.isHidden && 'opacity-60')}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 font-medium text-zinc-900">
            {t.isPinned && <Pin className="size-4 text-forest-700" aria-label="Sabit" />}
            {t.isLocked && <Lock className="size-4 text-zinc-500" aria-label="Kilitli" />}
            {t.isHidden && <EyeOff className="size-4 text-red-700" aria-label="Gizli" />}
            <span className="min-w-0">{t.title}</span>
            {t.isSolved && <span className="inline-flex items-center gap-0.5 rounded bg-forest-700 px-1.5 py-0.5 text-[11px] font-medium text-white"><CheckCircle2 className="size-3" />Çözüldü</span>}
          </p>
          <p className="mt-0.5 line-clamp-1 text-sm text-zinc-500">{t.excerpt}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
            <span className="font-medium text-zinc-700">{t.author.name}</span><RoleTag role={t.author.role} />
            {showCategory && <span>· {t.categoryName}</span>}
            {t.crop && <span>· {t.crop}</span>}
            <span>· {ago(t.lastActivityAt)}</span>
          </p>
        </div>
        <div className="shrink-0 text-right text-xs text-zinc-500">
          <p className="inline-flex items-center gap-1 font-medium text-zinc-700"><MessageSquare className="size-3.5" />{t.replyCount}</p>
          {t.hasEngineerReply && <p className="mt-1 text-forest-700">Mühendis yanıtladı</p>}
        </div>
      </div>
    </Link>
  )
}

/** Yeni konu / konu düzenleme. */
export function TopicSheet({ open, onClose, categories, initial, onSaved }) {
  const toast = useToast()
  const [f, setF] = useState(() => initial ?? { categoryId: categories?.[0]?.id ?? '', title: '', body: '', crop: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault()
    if (f.title.trim().length < 5) { toast('Başlık en az 5 karakter olmalıdır.', 'error'); return }
    if (f.body.trim().length < 10) { toast('Konu metni en az 10 karakter olmalıdır.', 'error'); return }
    setBusy(true)
    try {
      const dto = { categoryId: +f.categoryId, title: f.title, body: f.body, crop: f.crop || null }
      const r = initial?.id ? await forumApi.update(initial.id, dto) : await forumApi.create(dto)
      toast(r.message); onSaved(r.data)
    } catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} title={initial?.id ? 'Konuyu düzenle' : 'Yeni konu'}>
      <form onSubmit={save} className="space-y-3">
        <Select label="Kategori" value={f.categoryId} onChange={set('categoryId')} required>
          {categories?.filter((c) => c.isActive || c.id === +f.categoryId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Input label="Başlık" value={f.title} onChange={set('title')} maxLength={150} required placeholder="Örn. Buğdayda sarı pas başladı, ne yapmalıyım?" />
        <Textarea label="Açıklama" value={f.body} onChange={set('body')} maxLength={5000} rows={6} required placeholder="Durumu ayrıntılı anlatın: ürün, belirti, ne zaman başladı…" />
        <Select label="Ürün" hint="(isteğe bağlı)" value={f.crop ?? ''} onChange={set('crop')}>
          <option value="">—</option>{CROPS.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Button className="w-full" size="lg" loading={busy}>{initial?.id ? 'Kaydet' : 'Konuyu aç'}</Button>
      </form>
    </Sheet>
  )
}
