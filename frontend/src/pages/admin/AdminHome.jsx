import { Link } from 'react-router-dom'
import { ChevronRight, FolderTree, Landmark, MessagesSquare, Users } from 'lucide-react'
import { adminApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import { ErrorBox, SectionTitle, Spinner, useLoad } from '../../components/ui'
import { LOC } from '../../i18n/core'

const Stat = ({ label, value, to }) => {
  const body = <><p className="text-xs text-zinc-500">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p></>
  return to ? <Link to={to} className="bg-white p-4 hover:bg-zinc-50">{body}</Link> : <div className="bg-white p-4">{body}</div>
}

/** Sistem Yöneticisi özeti. */
export default function AdminHome() {
  const { user } = useAuth()
  const s = useLoad(adminApi.stats)
  return (
    <div>
      <div className="mb-5">
        <p className="text-sm text-zinc-500">{new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">Merhaba, {user.fullName}</h1>
      </div>
      <SectionTitle>Yönetim</SectionTitle>
      <div className="grid gap-2 sm:grid-cols-3">
        {[
          { to: '/yonetim/kategoriler', icon: FolderTree, label: 'Forum kategorileri', sub: 'Ekle, düzenle, sırala' },
          { to: '/topluluk', icon: MessagesSquare, label: 'Forum', sub: 'Sabitle, kilitle, gizle' },
          { to: '/yonetim/kullanicilar', icon: Users, label: 'Kullanıcılar', sub: 'Çiftçi, mühendis, yönetici' },
          { to: '/yonetim/destekler', icon: Landmark, label: 'Destek, hibe ve sigorta', sub: 'Başvuru tarihleri ve şartlar' },
        ].map((m) => (
          <Link key={m.to} to={m.to} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 hover:border-zinc-300 hover:bg-zinc-50">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-forest-50 text-forest-800"><m.icon className="size-[18px]" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{m.label}</span><span className="block truncate text-xs text-zinc-500">{m.sub}</span></span>
            <ChevronRight className="size-4 text-zinc-400" />
          </Link>
        ))}
      </div>
      <SectionTitle>Özet</SectionTitle>
      <ErrorBox error={s.error} />
      {s.loading ? <Spinner /> : s.data && (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 md:grid-cols-5">
          <Stat label="Çiftçi" value={s.data.farmers} to="/yonetim/kullanicilar" />
          <Stat label="Mühendis" value={s.data.engineers} to="/yonetim/kullanicilar" />
          <Stat label="Arazi" value={s.data.fields} />
          <Stat label="Bekleyen takip isteği" value={s.data.pendingFollows} />
          <Stat label="Mesaj" value={s.data.messages} />
          <Stat label="Forum konusu" value={s.data.topics} to="/topluluk" />
          <Stat label="Forum yanıtı" value={s.data.replies} />
          <Stat label="Gizlenen içerik" value={s.data.hiddenItems} />
          <Stat label="Sohbet" value={s.data.conversations} />
          <Stat label="Yönetici" value={s.data.admins} />
        </div>
      )}
    </div>
  )
}
