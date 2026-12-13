import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MessagesSquare, Plus, Search } from 'lucide-react'
import { forumApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { Button, Card, Empty, ErrorBox, PageTitle, Spinner, useLoad } from '../../components/ui'
import { TopicRow, TopicSheet } from './forumBits'

export default function Category() {
  const { id } = useParams()
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const cats = useLoad(forumApi.categories)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const topics = useLoad(() => forumApi.topics({ categoryId: id, q: term, page }), [id, term, page])
  const [creating, setCreating] = useState(false)
  const cat = cats.data?.find((c) => c.id === +id)
  const pages = topics.data ? Math.ceil(topics.data.total / topics.data.pageSize) : 1

  return (
    <div>
      <Link to="/topluluk" className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> Topluluk</Link>
      <PageTitle title={cat?.name ?? 'Kategori'} sub={cat?.description}
        action={!isAdmin && cat?.isActive && <Button size="sm" onClick={() => setCreating(true)}><Plus className="size-4" />Yeni konu</Button>} />
      <form onSubmit={(e) => { e.preventDefault(); setPage(1); setTerm(q.trim()) }} className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-zinc-400" />
        <input value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) setTerm('') }} placeholder="Bu kategoride ara" aria-label="Kategoride ara"
          className="h-12 w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-3 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100" />
      </form>
      <ErrorBox error={topics.error} />
      {topics.loading && !topics.data ? <Spinner /> : topics.data?.items.length === 0 ? (
        <Empty icon={MessagesSquare} title="Bu kategoride henüz konu yok">{!isAdmin && 'İlk konuyu siz açın.'}</Empty>
      ) : (
        <Card className="overflow-hidden !p-0"><div className="divide-y divide-zinc-100">{topics.data?.items.map((t) => <TopicRow key={t.id} t={t} />)}</div></Card>
      )}
      {pages > 1 && (
        <div className="mt-3 flex items-center justify-center gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Önceki</Button>
          <span className="text-sm text-zinc-500">{page} / {pages}</span>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sonraki</Button>
        </div>
      )}
      {creating && <TopicSheet open onClose={() => setCreating(false)} categories={cats.data} initial={{ categoryId: +id, title: '', body: '', crop: '' }} onSaved={(t) => navigate(`/topluluk/konu/${t.id}`)} />}
    </div>
  )
}
