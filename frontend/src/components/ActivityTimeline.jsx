import { useState } from 'react'
import { CheckCheck, Eye, ListChecks, MessageSquareText, Pencil, Trash2 } from 'lucide-react'
import { ACTIVITY, REVIEW, fmtAmount, fmtDate, fmtDateTime } from '../constants'
import { fileUrl } from '../api/client'
import { Button, Empty, Textarea, cx } from './ui'

/**
 * Uygulama geçmişi (en yeniden eskiye). Yüksek kontrastlı kartlar: güneş altında da okunur.
 * onEdit/onDelete: çiftçi kendi kaydını düzeltir/siler. onReview: bağlı mühendis "Görüldü"/"Onaylandı" ve not.
 */
export default function ActivityTimeline({ items, onEdit, onDelete, onReview, emptyText = 'Henüz uygulama kaydı yok' }) {
  if (!items?.length) return <Empty icon={ListChecks} title={emptyText} />
  return (
    <ol className="space-y-3">
      {items.map((a) => <Item key={a.id} a={a} onEdit={onEdit} onDelete={onDelete} onReview={onReview} />)}
    </ol>
  )
}

function Item({ a, onEdit, onDelete, onReview }) {
  const t = ACTIVITY[a.type] ?? ACTIVITY.Diger
  const [confirm, setConfirm] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(null)
  const amount = fmtAmount(a)
  const review = async (status) => {
    setBusy(status)
    try { await onReview(a, status, note); setNoteOpen(false); setNote('') } finally { setBusy(null) }
  }
  return (
    <li className="overflow-hidden rounded-2xl border-2 border-zinc-300 bg-white">
      <div className="flex items-stretch">
        <span className="w-2 shrink-0" style={{ background: t.color }} aria-hidden />
        <div className="min-w-0 flex-1 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-lg font-bold text-zinc-950">{t.label}</p>
            <p className="text-base font-semibold text-zinc-800">{fmtDate(a.date)}</p>
          </div>
          {a.product && <p className="mt-1 text-base font-semibold text-zinc-900">{a.product}</p>}
          {amount && <p className="text-base text-zinc-900">Miktar: <span className="font-semibold">{amount}</span></p>}
          {a.note && <p className="mt-1 text-[15px] text-zinc-800">{a.note}</p>}
          {a.photoUrl && <img src={fileUrl(a.photoUrl)} alt="Uygulama fotoğrafı" className="mt-2 h-32 rounded-xl object-cover" />}

          {(a.reviewStatus || a.engineerNote) && (
            <div className="mt-3 rounded-xl bg-zinc-100 p-3">
              {a.reviewStatus && (
                <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold', REVIEW[a.reviewStatus].cls)}>
                  {a.reviewStatus === 'Onaylandi' ? <CheckCheck className="size-4" /> : <Eye className="size-4" />}{REVIEW[a.reviewStatus].label}
                </span>
              )}
              {a.engineerNote && <p className="mt-2 flex gap-2 text-[15px] text-zinc-900"><MessageSquareText className="mt-0.5 size-4 shrink-0" />{a.engineerNote}</p>}
              {a.reviewerName && <p className="mt-1 text-xs text-zinc-600">{a.reviewerName}{a.reviewedAt && ` · ${fmtDateTime(a.reviewedAt)}`}</p>}
            </div>
          )}

          {(onEdit || onDelete) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {onEdit && <Button size="sm" variant="outline" className="h-11 px-4 text-sm" onClick={() => onEdit(a)}><Pencil className="size-4" />Düzenle</Button>}
              {onDelete && (confirm
                ? <><Button size="sm" variant="danger" className="h-11 px-4 text-sm" onClick={() => onDelete(a)}>Evet, sil</Button><Button size="sm" variant="ghost" className="h-11" onClick={() => setConfirm(false)}>Vazgeç</Button></>
                : <Button size="sm" variant="ghost" className="h-11 px-4 text-sm text-red-700" onClick={() => setConfirm(true)}><Trash2 className="size-4" />Sil</Button>)}
            </div>
          )}

          {onReview && (
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant={a.reviewStatus === 'Goruldu' ? 'primary' : 'outline'} className="h-11 px-4 text-sm" loading={busy === 'Goruldu'} onClick={() => review('Goruldu')}><Eye className="size-4" />Görüldü</Button>
                <Button size="sm" variant={a.reviewStatus === 'Onaylandi' ? 'primary' : 'outline'} className="h-11 px-4 text-sm" loading={busy === 'Onaylandi'} onClick={() => review('Onaylandi')}><CheckCheck className="size-4" />Onayla</Button>
                <Button size="sm" variant="ghost" className="h-11 px-4 text-sm" onClick={() => setNoteOpen(!noteOpen)}><MessageSquareText className="size-4" />{a.engineerNote ? 'Notu değiştir' : 'Not ekle'}</Button>
              </div>
              {noteOpen && (
                <div className="space-y-2">
                  <Textarea aria-label="Mühendis notu" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Örn. Doz yüksek, bir sonrakinde 8 kg/dekar yeterli." />
                  <Button size="sm" className="h-11 px-4" disabled={!note.trim()} loading={busy === 'note'} onClick={() => { setBusy('note'); onReview(a, a.reviewStatus ?? 'Goruldu', note).then(() => { setNoteOpen(false); setNote('') }).finally(() => setBusy(null)) }}>Notu kaydet</Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  )
}
