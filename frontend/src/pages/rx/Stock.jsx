import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { productsApi, stocksApi, usersApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { PRODUCT_TYPE, addDays, fmtDate, fmtNum } from '../../constants'
import { Button, Card, Empty, Input, PageTitle, Select, Sheet, Spinner, cx, useLoad, useToast } from '../../components/ui'

function StockForm({ onSaved }) {
  const { isEngineer } = useAuth()
  const toast = useToast()
  const products = useLoad(() => productsApi.list())
  const farmers = useLoad(() => (isEngineer ? usersApi.farmers() : Promise.resolve([])))
  const [s, setS] = useState({ productId: '', batchNo: '', quantity: '', expiryDate: addDays(365), userId: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })
  const p = products.data?.find((x) => x.id === +s.productId)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try { const r = await stocksApi.create({ ...s, productId: +s.productId, quantity: +s.quantity, userId: s.userId ? +s.userId : null }); toast(r.message); onSaved() }
    catch (x) { toast(x.message, 'error') } finally { setBusy(false) }
  }
  return (
    <form className="space-y-3" onSubmit={submit}>
      {isEngineer && <Select label="Çiftçi" required value={s.userId} onChange={set('userId')}><option value="">Seçin…</option>{farmers.data?.map((f) => <option key={f.id} value={f.id}>{f.fullName}</option>)}</Select>}
      <Select label="Ürün" required value={s.productId} onChange={set('productId')}>
        <option value="">Seçin…</option>
        {Object.keys(PRODUCT_TYPE).map((t) => <optgroup key={t} label={PRODUCT_TYPE[t]}>{products.data?.filter((x) => x.type === t).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>)}
      </Select>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Miktar" hint={p ? `(${p.unit})` : ''} type="number" step="0.01" min="0" required value={s.quantity} onChange={set('quantity')} />
        <Input label="Parti no" value={s.batchNo} onChange={set('batchNo')} />
      </div>
      <Input label="Son kullanma tarihi" type="date" required value={s.expiryDate} onChange={set('expiryDate')} />
      <Button className="w-full" size="lg" loading={busy}>Depoya ekle</Button>
    </form>
  )
}

/** Depo: parti bazlı stok, son kullanma tarihi takibi. Uygulama bildirildikçe stoktan otomatik düşülür. */
export default function Stock() {
  const { isEngineer } = useAuth()
  const toast = useToast()
  const list = useLoad(() => stocksApi.list())
  const [adding, setAdding] = useState(false)
  const remove = async (s) => { try { const r = await stocksApi.remove(s.id); toast(r.message); list.reload() } catch (e) { toast(e.message, 'error') } }
  const data = list.data ?? []
  const expired = data.filter((s) => s.isExpired && s.quantity > 0)
  const groups = isEngineer ? [...new Set(data.map((s) => s.ownerName))] : [null]

  return (
    <div>
      <PageTitle title="Depo" sub={isEngineer ? 'Çiftçi depolarındaki ilaç, gübre ve tohum stokları' : 'Deponuzdaki ilaç, gübre ve tohumlar'}
        action={<Button size="sm" onClick={() => setAdding(true)}><Plus className="size-4" />Stok ekle</Button>} />
      {expired.length > 0 && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          <b>{expired.length} parti</b> son kullanma tarihini geçmiş. Bu ürünler reçetede kullanılamaz; uygulamada kullanılırsa kayıt işaretlenir.
        </div>
      )}
      {list.loading ? <Spinner /> : !data.length ? <Empty title="Depo boş" /> : groups.map((g) => (
        <div key={g ?? 'me'} className="mb-4">
          {g && <h2 className="mb-2 text-sm font-semibold text-zinc-500">{g}</h2>}
          <Card className="divide-y divide-zinc-200 p-0">
            {data.filter((s) => !g || s.ownerName === g).map((s) => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{s.productName}</p>
                  <p className="text-xs text-zinc-500">{PRODUCT_TYPE[s.productType]}{s.batchNo && ` · Parti ${s.batchNo}`} · SKT {fmtDate(s.expiryDate)}</p>
                </div>
                {s.isExpired ? <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800">SKT geçti</span>
                  : s.expiresSoon ? <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">SKT yakın</span> : null}
                <span className={cx('w-24 text-right font-medium tabular-nums', s.quantity <= 0 && 'text-zinc-400')}>{fmtNum(s.quantity, 1)} {s.unit}</span>
                <button onClick={() => remove(s)} className="text-zinc-400 hover:text-red-700" aria-label="Sil"><Trash2 className="size-4" /></button>
              </div>
            ))}
          </Card>
        </div>
      ))}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Stok ekle">
        {adding && <StockForm onSaved={() => { setAdding(false); list.reload() }} />}
      </Sheet>
    </div>
  )
}
