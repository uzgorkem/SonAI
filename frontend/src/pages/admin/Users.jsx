import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, FileCheck2, Search } from 'lucide-react'
import { adminApi } from '../../api/services'
import { fmtDate, fmtPhone } from '../../constants'
import { Card, ErrorBox, PageTitle, Spinner, Tabs, useLoad } from '../../components/ui'

const ROLE = { Farmer: 'Çiftçi', Engineer: 'Mühendis', Admin: 'Yönetici' }

export default function Users() {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [role, setRole] = useState('all')
  const list = useLoad(() => adminApi.users(term), [term])
  const items = (list.data ?? []).filter((u) => role === 'all' || u.role === role)
  const count = (r) => (list.data ?? []).filter((u) => u.role === r).length
  return (
    <div>
      <Link to="/" className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> Özet</Link>
      <PageTitle title="Kullanıcılar" sub="T.C. kimlik numaraları ve diplomalar burada da gösterilmez." />
      <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()) }} className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-zinc-400" />
        <input value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) setTerm('') }} placeholder="İsim veya telefon ara" aria-label="Kullanıcı ara"
          className="h-12 w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-3 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-100" />
      </form>
      <Tabs value={role} onChange={setRole} tabs={[{ value: 'all', label: `Tümü (${list.data?.length ?? 0})` }, { value: 'Farmer', label: `Çiftçi (${count('Farmer')})` }, { value: 'Engineer', label: `Mühendis (${count('Engineer')})` }, { value: 'Admin', label: `Yönetici (${count('Admin')})` }]} />
      <ErrorBox error={list.error} />
      {list.loading ? <Spinner /> : (
        <Card className="overflow-hidden !p-0">
          <ul className="divide-y divide-zinc-100">
            {items.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{u.fullName} <span className="ml-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600">{ROLE[u.role]}</span></p>
                  <p className="truncate text-xs text-zinc-500">{[u.phone && fmtPhone(u.phone), u.email, u.companyName, u.district].filter(Boolean).join(' · ') || '—'}</p>
                </div>
                <div className="shrink-0 text-right text-xs text-zinc-500">
                  {u.hasDiploma && <p className="inline-flex items-center gap-1 text-forest-700"><FileCheck2 className="size-3.5" />Diploma</p>}
                  <p>{fmtDate(u.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
