import { useState } from 'react'
import { BadgeCheck, Clock, GraduationCap, MessageCircle, Search, UserPlus, X } from 'lucide-react'
import { followsApi } from '../../api/services'
import { useChat } from '../../context/ChatContext'
import { Badge, Button, Card, Empty, ErrorBox, PageTitle, Sheet, Spinner, Textarea, useLoad, useToast } from '../../components/ui'
import { LOC } from '../../i18n/core'

const STATUS = {
  Onaylandi: { label: 'Takip ediliyor', cls: 'bg-forest-50 text-forest-800', icon: BadgeCheck },
  Bekliyor: { label: 'Onay bekliyor', cls: 'bg-amber-50 text-amber-800', icon: Clock },
  Reddedildi: { label: 'Reddedildi', cls: 'bg-zinc-100 text-zinc-600', icon: X },
}

/** Çiftçi: mühendisleri bulur, takip isteği gönderir. Onaylanan mühendis arazilerini görür ve reçete yazar. */
export default function Engineers() {
  const { openWith, followVersion } = useChat()
  const toast = useToast()
  const list = useLoad(followsApi.engineers, [followVersion])
  const [q, setQ] = useState('')
  const [asking, setAsking] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(null)

  const send = async () => {
    setBusy(asking.userId)
    try { const r = await followsApi.request(asking.userId, note); toast(r.message); setAsking(null); setNote(''); list.reload() } catch (e) { toast(e.message, 'error') } finally { setBusy(null) }
  }
  const remove = async (e) => {
    setBusy(e.userId)
    try { const r = await followsApi.remove(e.followId); toast(r.message); list.reload() } catch (x) { toast(x.message, 'error') } finally { setBusy(null) }
  }
  const s = q.trim().toLocaleLowerCase(LOC())
  const items = (list.data ?? []).filter((e) => !s || `${e.name} ${e.companyName ?? ''} ${e.district ?? ''}`.toLocaleLowerCase(LOC()).includes(s))

  return (
    <div>
      <PageTitle title="Mühendisler" sub="Takip ettiğiniz ve onaylayan mühendis arazilerinizi görür, reçete yazar ve sizinle mesajlaşır." />
      <label className="relative mb-3 block">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-zinc-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="İsim, firma veya ilçe ara" aria-label="Mühendis ara"
          className="h-12 w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-3 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100" />
      </label>
      <ErrorBox error={list.error} />
      {list.loading && !list.data ? <Spinner /> : items.length === 0 ? <Empty icon={GraduationCap} title="Mühendis bulunamadı" /> : (
        <div className="grid gap-2 md:grid-cols-2">
          {items.map((e) => {
            const st = e.status ? STATUS[e.status] : null
            return (
              <Card key={e.userId} className="flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-forest-50 text-forest-800"><GraduationCap className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{e.name}</p>
                    <p className="truncate text-sm text-zinc-500">{[e.companyName, e.district].filter(Boolean).join(' · ') || 'Ziraat mühendisi'}</p>
                    <p className="text-xs text-zinc-500">{e.followerCount} çiftçi takip ediyor</p>
                  </div>
                  {st && <Badge className={st.cls}><st.icon className="size-3.5" />{st.label}</Badge>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(!e.status || e.status === 'Reddedildi') && <Button size="sm" onClick={() => setAsking(e)}><UserPlus className="size-4" />{e.status ? 'Tekrar iste' : 'Takip et'}</Button>}
                  {e.status === 'Bekliyor' && <Button size="sm" variant="outline" loading={busy === e.userId} onClick={() => remove(e)}>İsteği geri çek</Button>}
                  {e.status === 'Onaylandi' && <Button size="sm" variant="outline" loading={busy === e.userId} onClick={() => remove(e)}>Takibi bırak</Button>}
                  <Button size="sm" variant="ghost" onClick={() => openWith(e.userId).catch((x) => toast(x.message, 'error'))}><MessageCircle className="size-4" />Mesaj</Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <Sheet open={!!asking} onClose={() => setAsking(null)} title="Takip isteği gönder">
        <p className="mb-3 text-sm text-zinc-600"><b className="font-medium text-zinc-900">{asking?.name}</b> isteğinizi onayladığında arazilerinizi, mahsullerinizi, reçetelerinizi ve teşhislerinizi görebilecek, size reçete yazabilecek. İstediğiniz zaman takibi bırakabilirsiniz.</p>
        <Textarea label="Not" hint="(isteğe bağlı)" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Örn. Polatlı'da 85 dekar buğdayım var." />
        <Button className="mt-3 w-full" size="lg" loading={!!busy} onClick={send}><UserPlus className="size-5" />İsteği gönder</Button>
      </Sheet>
    </div>
  )
}
