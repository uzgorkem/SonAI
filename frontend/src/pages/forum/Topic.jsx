import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, LockOpen, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import { forumApi } from '../../api/services'
import { Button, Card, ErrorBox, Spinner, Textarea, cx, useLoad, useToast } from '../../components/ui'
import { RoleTag, TopicSheet, ago } from './forumBits'

/** Konu ve yanıtlar. Çözüm işaretleme (konu sahibi / mühendis), düzenleme, yönetici moderasyonu. */
export default function Topic() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const topic = useLoad(() => forumApi.topic(id), [id])
  const cats = useLoad(forumApi.categories)
  const [data, setData] = useState(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editReply, setEditReply] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const t = data ?? topic.data

  const run = async (key, fn, after) => {
    setBusy(key)
    try { const r = await fn(); if (r.message) toast(r.message); if (r.data) setData(r.data); setConfirm(null); after?.(r) } catch (e) { toast(e.message, 'error') } finally { setBusy(null) }
  }

  if (topic.loading && !t) return <Spinner />
  if (topic.error) return <ErrorBox error={topic.error} />

  return (
    <div className="space-y-3">
      <Link to={`/topluluk/k/${t.categoryId}`} className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> {t.categoryName}</Link>
      <Card className={cx(t.isHidden && 'border-red-200 bg-red-50/40')}>
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
          {t.isPinned && <span className="inline-flex items-center gap-1 rounded bg-forest-50 px-1.5 py-0.5 font-medium text-forest-800"><Pin className="size-3" />Sabit</span>}
          {t.isLocked && <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 font-medium text-zinc-700"><Lock className="size-3" />Kilitli</span>}
          {t.isHidden && <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 font-medium text-red-800"><EyeOff className="size-3" />Gizli (yalnızca yönetici görür)</span>}
          {t.crop && <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700">{t.crop}</span>}
        </div>
        <h1 className="text-xl font-semibold tracking-tight">{t.title}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
          <span className="font-medium text-zinc-700">{t.author.name}</span><RoleTag role={t.author.role} />
          {t.author.district && <span>· {t.author.district}</span>}<span>· {ago(t.createdAt)}</span>{t.updatedAt && <span>· düzenlendi</span>}
          <span className="inline-flex items-center gap-0.5">· <Eye className="size-3" />{t.viewCount}</span>
        </p>
        <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{t.body}</p>
        {(t.canEdit || t.canModerate) && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-100 pt-3">
            {t.canEdit && <Button size="sm" variant="outline" onClick={() => setEditing(true)}><Pencil className="size-4" />Düzenle</Button>}
            {t.canModerate && <>
              <Button size="sm" variant="outline" loading={busy === 'pin'} onClick={() => run('pin', () => forumApi.moderate(t.id, { isPinned: !t.isPinned }))}>{t.isPinned ? <><PinOff className="size-4" />Sabitlemeyi kaldır</> : <><Pin className="size-4" />Sabitle</>}</Button>
              <Button size="sm" variant="outline" loading={busy === 'lock'} onClick={() => run('lock', () => forumApi.moderate(t.id, { isLocked: !t.isLocked }))}>{t.isLocked ? <><LockOpen className="size-4" />Kilidi aç</> : <><Lock className="size-4" />Kilitle</>}</Button>
              <Button size="sm" variant="outline" loading={busy === 'hide'} onClick={() => run('hide', () => forumApi.moderate(t.id, { isHidden: !t.isHidden }))}>{t.isHidden ? <><Eye className="size-4" />Göster</> : <><EyeOff className="size-4" />Gizle</>}</Button>
            </>}
            {t.canEdit && (confirm === 'topic'
              ? <Button size="sm" variant="danger" loading={busy === 'del'} onClick={() => run('del', () => forumApi.remove(t.id), () => navigate(`/topluluk/k/${t.categoryId}`))}>Emin misiniz? Sil</Button>
              : <Button size="sm" variant="ghost" onClick={() => setConfirm('topic')}><Trash2 className="size-4" />Sil</Button>)}
          </div>
        )}
      </Card>

      <h2 className="pt-2 text-sm font-semibold text-zinc-500">{t.replies.length} yanıt</h2>
      {t.replies.map((r) => (
        <Card key={r.id} className={cx(r.isAccepted && 'border-forest-300 bg-forest-50/50', r.isHidden && 'border-red-200 bg-red-50/40 opacity-80')}>
          {r.isAccepted && <p className="mb-2 inline-flex items-center gap-1 rounded bg-forest-700 px-2 py-0.5 text-xs font-medium text-white"><CheckCircle2 className="size-3.5" />Çözüm</p>}
          {r.isHidden && <p className="mb-2 inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800"><EyeOff className="size-3.5" />Gizli</p>}
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
            <span className="font-medium text-zinc-800">{r.author.name}</span><RoleTag role={r.author.role} />
            {r.author.companyName && <span>· {r.author.companyName}</span>}<span>· {ago(r.createdAt)}</span>{r.updatedAt && <span>· düzenlendi</span>}
          </p>
          {editReply?.id === r.id ? (
            <div className="mt-2 space-y-2">
              <Textarea value={editReply.body} onChange={(e) => setEditReply({ ...editReply, body: e.target.value })} rows={4} maxLength={3000} aria-label="Yanıtı düzenle" />
              <div className="flex gap-2">
                <Button size="sm" loading={busy === `e${r.id}`} onClick={() => run(`e${r.id}`, () => forumApi.updateReply(r.id, editReply.body), () => setEditReply(null))}>Kaydet</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditReply(null)}>Vazgeç</Button>
              </div>
            </div>
          ) : <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{r.body}</p>}
          {(t.canAccept || r.canEdit || t.canModerate) && editReply?.id !== r.id && (
            <div className="mt-3 flex flex-wrap gap-1">
              {t.canAccept && !r.isHidden && <Button size="sm" variant="ghost" loading={busy === `a${r.id}`} onClick={() => run(`a${r.id}`, () => forumApi.accept(r.id))}><CheckCircle2 className="size-4" />{r.isAccepted ? 'Çözüm işaretini kaldır' : 'Çözüm olarak işaretle'}</Button>}
              {r.canEdit && <Button size="sm" variant="ghost" onClick={() => setEditReply({ id: r.id, body: r.body })}><Pencil className="size-4" />Düzenle</Button>}
              {t.canModerate && <Button size="sm" variant="ghost" loading={busy === `h${r.id}`} onClick={() => run(`h${r.id}`, () => forumApi.hideReply(r.id, !r.isHidden))}>{r.isHidden ? <><Eye className="size-4" />Göster</> : <><EyeOff className="size-4" />Gizle</>}</Button>}
              {r.canEdit && (confirm === r.id
                ? <Button size="sm" variant="danger" loading={busy === `d${r.id}`} onClick={() => run(`d${r.id}`, () => forumApi.deleteReply(r.id))}>Emin misiniz? Sil</Button>
                : <Button size="sm" variant="ghost" onClick={() => setConfirm(r.id)}><Trash2 className="size-4" />Sil</Button>)}
            </div>
          )}
        </Card>
      ))}

      {t.canReply ? (
        <Card>
          <Textarea label="Yanıtınız" value={reply} onChange={(e) => setReply(e.target.value)} rows={4} maxLength={3000} placeholder="Deneyiminizi ya da önerinizi yazın." />
          <Button className="mt-2" loading={busy === 'reply'} disabled={reply.trim().length < 2} onClick={() => run('reply', () => forumApi.reply(t.id, reply), () => setReply(''))}>Yanıt gönder</Button>
        </Card>
      ) : t.isLocked ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-600"><Lock className="mr-1 inline size-4" />Bu konu kilitli, yeni yanıt yazılamaz.</p> : null}

      {editing && <TopicSheet open onClose={() => setEditing(false)} categories={cats.data}
        initial={{ id: t.id, categoryId: t.categoryId, title: t.title, body: t.body, crop: t.crop ?? '' }}
        onSaved={(d) => { setData(d); setEditing(false) }} />}
    </div>
  )
}
