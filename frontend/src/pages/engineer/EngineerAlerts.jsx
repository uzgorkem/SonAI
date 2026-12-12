import { useState } from 'react'
import { Megaphone, Send } from 'lucide-react'
import { alertsApi } from '../../api/services'
import { CROPS, DISTRICTS, SEVERITY } from '../../constants'
import { Button, Card, Empty, Input, PageTitle, Select, Spinner, Textarea, useLoad, useToast } from '../../components/ui'
import AlertList from '../../components/AlertList'

const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)

/** Modül 4: Erken uyarı / risk duyurusu yayınlama. Seçilen ürünü eken çiftçilerin ekranında öne çıkar. */
export default function EngineerAlerts() {
  const toast = useToast()
  const list = useLoad(alertsApi.active)
  const empty = { title: '', message: '', crop: '', district: '', severity: 'Uyari', validUntil: inDays(14) }
  const [a, setA] = useState(empty)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value })

  const publish = async (e) => {
    e.preventDefault(); setBusy(true)
    try { const r = await alertsApi.create({ ...a, crop: a.crop || null, district: a.district || null }); toast(r.message); setA(empty); list.reload() }
    catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  const remove = async (al) => { await alertsApi.remove(al.id); list.reload() }

  return (
    <div className="space-y-4">
      <PageTitle icon={Megaphone} title="Erken uyarı yayınla" />
      <Card>
        <form className="space-y-3" onSubmit={publish}>
          <Input label="Başlık" required value={a.title} onChange={set('title')} placeholder="Örn. Elma içkurdu ilk uçuş" />
          <Textarea label="Mesaj" required value={a.message} onChange={set('message')} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Ürün" value={a.crop} onChange={set('crop')}><option value="">Tüm ürünler</option>{CROPS.map((c) => <option key={c}>{c}</option>)}</Select>
            <Select label="Bölge (ilçe)" value={a.district} onChange={set('district')}><option value="">Tüm bölgeler</option>{DISTRICTS.map((c) => <option key={c}>{c}</option>)}</Select>
            <Select label="Önem" value={a.severity} onChange={set('severity')}>{Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
            <Input label="Geçerlilik" type="date" value={a.validUntil} onChange={set('validUntil')} />
          </div>
          <Button className="w-full" size="lg" variant="amber" loading={busy}><Send className="size-5" />Yayınla</Button>
        </form>
      </Card>
      <h2 className="pt-2 text-sm font-semibold text-zinc-500">Aktif uyarılar</h2>
      {list.loading ? <Spinner /> : list.data?.length ? <AlertList alerts={list.data} onDelete={remove} /> : <Empty title="Aktif uyarı yok" />}
    </div>
  )
}
