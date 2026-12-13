import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ClipboardList, ListChecks, Map, MessageCircle, Phone, UserMinus, Users, X } from 'lucide-react'
import { followsApi } from '../../api/services'
import { useChat } from '../../context/ChatContext'
import { fmtDateTime, fmtNum, fmtPhone } from '../../constants'
import { Button, Card, Empty, ErrorBox, PageTitle, Spinner, Tabs, useLoad, useToast } from '../../components/ui'

/** Mühendis: gelen takip istekleri ve bağlı çiftçiler. Onaylanan çiftçinin verileri görünür olur. */
export default function MyFarmers() {
  const { openWith, refreshFollows, followVersion } = useChat()
  const toast = useToast()
  const list = useLoad(() => followsApi.mine(), [followVersion])
  const [tab, setTab] = useState(null)
  const [busy, setBusy] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const pending = list.data?.filter((x) => x.status === 'Bekliyor') ?? []
  const linked = list.data?.filter((x) => x.status === 'Onaylandi') ?? []
  const rejected = list.data?.filter((x) => x.status === 'Reddedildi') ?? []
  const active = tab ?? (pending.length ? 'pending' : 'linked')

  const act = async (fn, id, key) => {
    setBusy(`${key}${id}`)
    try { const r = await fn(id); toast(r.message); setConfirm(null); await list.reload(); refreshFollows() } catch (e) { toast(e.message, 'error') } finally { setBusy(null) }
  }

  const items = { pending, linked, rejected }[active]
  return (
    <div>
      <PageTitle title="Çiftçilerim" sub="Takip isteğini onayladığınız çiftçilerin arazilerini görür, reçete yazarsınız." />
      <Tabs value={active} onChange={setTab} tabs={[
        { value: 'pending', label: `İstekler (${pending.length})` },
        { value: 'linked', label: `Bağlı çiftçiler (${linked.length})` },
        { value: 'rejected', label: `Reddedilen (${rejected.length})` },
      ]} />
      <ErrorBox error={list.error} />
      {list.loading && !list.data ? <Spinner /> : items.length === 0 ? (
        <Empty icon={Users} title={active === 'pending' ? 'Bekleyen istek yok' : active === 'linked' ? 'Henüz bağlı çiftçi yok' : 'Reddedilen istek yok'}>
          {active === 'linked' && 'Çiftçiler Mühendisler sayfasından sizi takip etmek isteyebilir.'}
        </Empty>
      ) : (
        <div className="space-y-2">
          {items.map((f) => (
            <Card key={f.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{f.farmerName}</p>
                  <p className="text-sm text-zinc-500">{[f.farmerDistrict, f.farmerVillage].filter(Boolean).join(' · ') || 'Konum belirtilmemiş'}</p>
                  {f.status === 'Onaylandi' && <p className="mt-1 text-sm text-zinc-700">{f.fieldCount} arazi · {fmtNum(f.totalDecare, 1)} dekar{f.farmerPhone && <> · <a href={`tel:${f.farmerPhone}`} className="inline-flex items-center gap-1 text-forest-700"><Phone className="size-3.5" />{fmtPhone(f.farmerPhone)}</a></>}</p>}
                  {f.note && <p className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700">“{f.note}”</p>}
                  <p className="mt-1 text-xs text-zinc-400">İstek: {fmtDateTime(f.requestedAt)}{f.respondedAt && ` · Yanıt: ${fmtDateTime(f.respondedAt)}`}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {f.status === 'Bekliyor' && <>
                  <Button size="sm" loading={busy === `a${f.id}`} onClick={() => act(followsApi.approve, f.id, 'a')}><Check className="size-4" />Onayla</Button>
                  <Button size="sm" variant="outline" loading={busy === `r${f.id}`} onClick={() => act(followsApi.reject, f.id, 'r')}><X className="size-4" />Reddet</Button>
                </>}
                {f.status === 'Onaylandi' && <>
                  <Link to={`/uygulamalar?ciftci=${f.farmerId}`}><Button size="sm"><ListChecks className="size-4" />Uygulamalar</Button></Link>
                  <Link to={`/harita?ciftci=${f.farmerId}`}><Button size="sm" variant="outline"><Map className="size-4" />Arazileri</Button></Link>
                  <Link to={`/receteler/yeni?ciftci=${f.farmerId}`}><Button size="sm" variant="outline"><ClipboardList className="size-4" />Reçete yaz</Button></Link>
                  <Button size="sm" variant="outline" onClick={() => openWith(f.farmerId).catch((e) => toast(e.message, 'error'))}><MessageCircle className="size-4" />Mesaj</Button>
                  {confirm === f.id
                    ? <Button size="sm" variant="danger" loading={busy === `d${f.id}`} onClick={() => act(followsApi.remove, f.id, 'd')}>Emin misiniz? Kaldır</Button>
                    : <Button size="sm" variant="ghost" onClick={() => setConfirm(f.id)}><UserMinus className="size-4" />Bağlantıyı kaldır</Button>}
                </>}
                {f.status === 'Reddedildi' && <Button size="sm" variant="outline" loading={busy === `a${f.id}`} onClick={() => act(followsApi.approve, f.id, 'a')}><Check className="size-4" />Yine de onayla</Button>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
