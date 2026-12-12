import { useState } from 'react'
import { Link } from 'react-router-dom'
import { auditApi } from '../../api/services'
import { fmtDateTime } from '../../constants'
import { Card, Empty, PageTitle, Select, Spinner, useLoad } from '../../components/ui'

const ENTITY = { Prescription: 'Reçete', PrescriptionApplication: 'Uygulama', Product: 'Ürün', StockItem: 'Stok', PrescriptionTemplate: 'Şablon' }

function Changes({ json }) {
  let c = {}; try { c = JSON.parse(json) } catch { /* yok */ }
  const rows = Object.entries(c).slice(0, 6)
  if (!rows.length) return null
  return (
    <p className="mt-1 text-xs text-zinc-500">
      {rows.map(([k, v]) => <span key={k} className="mr-3 inline-block">{k}: {v && typeof v === 'object' ? <>{v.eski ?? '—'} → <b className="font-medium text-zinc-700">{v.yeni ?? '—'}</b></> : String(v)}</span>)}
    </p>
  )
}

/** Denetim izi: kim, ne zaman, neyi değiştirdi. */
export default function AuditLog() {
  const [entity, setEntity] = useState('')
  const log = useLoad(() => auditApi.list({ entity, take: 200 }), [entity])
  return (
    <div>
      <PageTitle title="Değişiklik geçmişi" sub="Reçete, uygulama, katalog ve stok üzerindeki tüm işlemler" />
      <Select className="mb-4 max-w-xs" value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Kayıt türü">
        <option value="">Tüm kayıtlar</option>{Object.entries(ENTITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </Select>
      {log.loading ? <Spinner /> : !log.data?.length ? <Empty title="Kayıt yok" /> : (
        <Card className="divide-y divide-zinc-200 p-0">
          {log.data.map((l) => (
            <div key={l.id} className="px-4 py-2.5">
              <p className="text-sm">
                <span className="font-medium">{ENTITY[l.entityName] ?? l.entityName} #{l.entityId}</span> · {l.action}
                {l.entityName === 'Prescription' && l.action !== 'Silindi' && <Link to={`/receteler/${l.entityId}`} className="ml-2 text-forest-800">Aç</Link>}
              </p>
              <p className="text-xs text-zinc-500">{fmtDateTime(l.createdAt)} · {l.userName}</p>
              <Changes json={l.changes} />
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
