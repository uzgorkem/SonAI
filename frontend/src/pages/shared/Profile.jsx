import { useState } from 'react'
import { FileText } from 'lucide-react'
import { usersApi } from '../../api/services'
import { DEMO } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { fmtPhone } from '../../constants'
import LangSwitch from '../../components/LangSwitch'
import { I18N_ENABLED } from '../../i18n/core'
import { Button, Card, ErrorBox, PageTitle, Spinner, useLoad, useToast } from '../../components/ui'

/** Hesap bilgileri. T.C. kimlik no maskeli gösterilir, diploma sadece sahibine açılır. */
export default function Profile() {
  const { isEngineer } = useAuth()
  const me = useLoad(usersApi.me)
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  if (me.loading) return <Spinner />
  if (me.error) return <ErrorBox error={me.error} />
  const u = me.data
  const openDiploma = async () => {
    setBusy(true)
    try { const b = await usersApi.diploma(); window.open(URL.createObjectURL(b), '_blank') } catch (e) { toast(e.message, 'error') } finally { setBusy(false) }
  }
  const rows = [['Ad', u.firstName], ['Soyad', u.lastName], ['Telefon', fmtPhone(u.phone)], ['E-posta', u.email || '—'], ['İlçe', u.district || '—'],
    ...(isEngineer ? [['Firma', u.companyName || '—'], ['T.C. kimlik no', u.nationalIdMasked || '—']] : [])]
  return (
    <div>
      <PageTitle title="Hesabım" sub={u.role === 'Admin' ? 'Sistem yöneticisi hesabı' : isEngineer ? 'Ziraat mühendisi hesabı' : 'Çiftçi hesabı'} />
      {I18N_ENABLED && <Card className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm"><p className="font-medium">Dil</p><p className="text-zinc-500">Seçiminiz hesabınıza kaydedilir.</p></div>
        <LangSwitch />
      </Card>}
      <Card className="p-0">
        <dl className="divide-y divide-zinc-100">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm"><dt className="text-zinc-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
        </dl>
      </Card>
      {isEngineer && (
        <Card className="mt-4 flex items-center gap-3">
          <FileText className="size-5 text-zinc-500" />
          <div className="flex-1 text-sm"><p className="font-medium">Mühendislik diploması</p><p className="text-zinc-500">{u.hasDiploma ? 'Yüklendi. Sadece siz görüntüleyebilirsiniz.' : 'Demo hesabında diploma yok.'}</p></div>
          {u.hasDiploma && !DEMO && <Button size="sm" variant="outline" loading={busy} onClick={openDiploma}>Görüntüle</Button>}
        </Card>
      )}
    </div>
  )
}
