import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, MessagesSquare, Plus, Search, Settings2 } from 'lucide-react'
import { forumApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { Button, Card, Empty, ErrorBox, PageTitle, SectionTitle, Spinner, useLoad } from '../../components/ui'
import { ICONS, TopicRow, TopicSheet, ago } from './forumBits'

/** Topluluk forumu: kategoriler ve son konular. */
export default function Forum() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const cats = useLoad(forumApi.categories)
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [mine, setMine] = useState(false)
  const topics = useLoad(() => forumApi.topics({ q: term, mine }), [term, mine])
  const [creating, setCreating] = useState(false)

  return (
    <div>
      <PageTitle title="Topluluk" sub="Çiftçi ve mühendislerin forumu. Sorunuzu ilgili kategoride açın."
        action={isAdmin
          ? <Link to="/yonetim/kategoriler"><Button size="sm" variant="outline"><Settings2 className="size-4" />Kategoriler</Button></Link>
          : <Button size="sm" onClick={() => setCreating(true)} disabled={!cats.data?.length}><Plus className="size-4" />Yeni konu</Button>} />
      <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()) }} className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-zinc-400" />
        <input value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) setTerm('') }} placeholder="Konularda ara" aria-label="Konularda ara"
          className="h-12 w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-3 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100" />
      </form>

      {!term && (
        <>
          <SectionTitle>Kategoriler</SectionTitle>
          <ErrorBox error={cats.error} />
          {cats.loading ? <Spinner /> : cats.data?.length === 0 ? <Empty icon={MessagesSquare} title="Henüz kategori yok">Kategorileri sistem yöneticisi ekler.</Empty> : (
            <div className="grid gap-2 sm:grid-cols-2">
              {cats.data.map((c) => {
                const I = ICONS[c.icon] ?? MessagesSquare
                return (
                  <Link key={c.id} to={`/topluluk/k/${c.id}`} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 hover:border-zinc-300 hover:bg-zinc-50">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-forest-50 text-forest-800"><I className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 font-medium">{c.name}{!c.isActive && <span className="rounded bg-zinc-100 px-1.5 text-[11px] text-zinc-500">Pasif</span>}</span>
                      <span className="block truncate text-xs text-zinc-500">{c.description}</span>
                      <span className="block truncate text-xs text-zinc-400">{c.topicCount} konu · {c.replyCount} yanıt{c.lastActivityAt && ` · ${ago(c.lastActivityAt)}`}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-zinc-400" />
                  </Link>
                )
              })}
            </div>
          )}
        </>
      )}

      <SectionTitle action={!isAdmin && !term && (
        <button onClick={() => setMine(!mine)} className="text-sm font-medium text-forest-700">{mine ? 'Tüm konular' : 'Konularım'}</button>
      )}>{term ? `“${term}” için sonuçlar` : mine ? 'Konularım' : 'Son konular'}</SectionTitle>
      {topics.loading && !topics.data ? <Spinner /> : topics.data?.items.length === 0 ? <Empty icon={MessagesSquare} title="Konu bulunamadı" /> : (
        <Card className="overflow-hidden !p-0"><div className="divide-y divide-zinc-100">{topics.data?.items.map((t) => <TopicRow key={t.id} t={t} showCategory />)}</div></Card>
      )}
      {creating && <TopicSheet open onClose={() => setCreating(false)} categories={cats.data} onSaved={(t) => navigate(`/topluluk/konu/${t.id}`)} />}
    </div>
  )
}
