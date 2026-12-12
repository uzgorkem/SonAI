import { useState } from 'react'
import { BadgeCheck, MessageCircle, Pin, Users } from 'lucide-react'
import { communityApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { CROPS, DISTRICTS, fmtDateTime } from '../../constants'
import { Badge, Button, Card, Empty, PageTitle, Select, Spinner, Textarea, cx, useLoad, useToast } from '../../components/ui'

function Post({ p, onReply }) {
  const { isEngineer } = useAuth()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const reply = async () => { setBusy(true); await onReply(p.id, text).finally(() => setBusy(false)); setText(''); setOpen(false) }

  return (
    <Card className={cx(p.hasEngineerAnswer && 'border-2 border-forest-700')}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {p.hasEngineerAnswer && <Badge className="bg-forest-800 text-white"><Pin className="size-4" />Sabitlendi</Badge>}
        <b>{p.authorName}</b><span className="text-stone-600">{fmtDateTime(p.createdAt)}</span>
        {p.crop && <Badge className="bg-soil-100 text-soil-700">{p.crop}</Badge>}
        {p.district && <Badge className="bg-stone-200 text-stone-800">{p.district}</Badge>}
      </div>
      <p className="mt-2 text-[17px]">{p.content}</p>

      {p.replies.length > 0 && (
        <div className="mt-3 space-y-2">
          {p.replies.map((r) => (
            <div key={r.id} className={cx('rounded-xl p-3', r.isEngineerApproved ? 'border-2 border-forest-700 bg-forest-50' : 'bg-stone-100')}>
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <b>{r.authorName}</b>
                {r.isEngineerApproved && <Badge className="bg-forest-800 text-white"><BadgeCheck className="size-4" />Mühendis Onaylı</Badge>}
                <span className="text-stone-600">{fmtDateTime(r.createdAt)}</span>
              </p>
              <p className="mt-0.5">{r.content}</p>
            </div>
          ))}
        </div>
      )}

      {open ? (
        <div className="mt-3 space-y-2">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={isEngineer ? 'Uzman yanıtınız (Mühendis Onaylı olarak sabitlenir)' : 'Yanıtınız'} />
          <div className="flex gap-2"><Button size="sm" loading={busy} disabled={!text.trim()} onClick={reply}>Gönder</Button><Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Vazgeç</Button></div>
        </div>
      ) : (
        <Button size="sm" variant="ghost" className="mt-2" onClick={() => setOpen(true)}><MessageCircle className="size-5" />Yanıtla</Button>
      )}
    </Card>
  )
}

/** Modül 8: Topluluk akışı. Mühendis yanıtı olan paylaşımlar en üste sabitlenir. */
export default function Community({ embedded }) {
  const { user } = useAuth()
  const toast = useToast()
  const [filter, setFilter] = useState({ crop: '', district: '' })
  const feed = useLoad(() => communityApi.feed(filter.crop, filter.district), [filter.crop, filter.district])
  const [post, setPost] = useState({ content: '', crop: '', district: user.district || '' })
  const [busy, setBusy] = useState(false)

  const share = async () => {
    setBusy(true)
    try { const r = await communityApi.create({ ...post, crop: post.crop || null, district: post.district || null }); toast(r.message); setPost({ ...post, content: '' }); feed.reload() }
    catch (e) { toast(e.message, 'error') } finally { setBusy(false) }
  }
  const reply = async (id, content) => {
    try { await communityApi.reply(id, content); feed.reload() } catch (e) { toast(e.message, 'error') }
  }

  return (
    <div className="space-y-4">
      {!embedded && <PageTitle icon={Users} title="Çiftçi topluluğu" />}
      <Card className="space-y-3">
        <Textarea value={post.content} onChange={(e) => setPost({ ...post, content: e.target.value })} placeholder="Tecrübenizi paylaşın veya soru sorun…" />
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <Select value={post.crop} onChange={(e) => setPost({ ...post, crop: e.target.value })}><option value="">Ürün</option>{CROPS.map((c) => <option key={c}>{c}</option>)}</Select>
          <Select value={post.district} onChange={(e) => setPost({ ...post, district: e.target.value })}><option value="">Bölge</option>{DISTRICTS.map((c) => <option key={c}>{c}</option>)}</Select>
          <Button loading={busy} disabled={!post.content.trim()} onClick={share}>Paylaş</Button>
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-2">
        <Select label="Ürüne göre" value={filter.crop} onChange={(e) => setFilter({ ...filter, crop: e.target.value })}><option value="">Tümü</option>{CROPS.map((c) => <option key={c}>{c}</option>)}</Select>
        <Select label="Bölgeye göre" value={filter.district} onChange={(e) => setFilter({ ...filter, district: e.target.value })}><option value="">Tümü</option>{DISTRICTS.map((c) => <option key={c}>{c}</option>)}</Select>
      </div>
      {feed.loading ? <Spinner /> : feed.data?.length ? feed.data.map((p) => <Post key={p.id} p={p} onReply={reply} />) : <Empty title="Bu filtrede paylaşım yok" />}
    </div>
  )
}
