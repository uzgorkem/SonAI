import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { fieldsApi } from '../../api/services'
import { ErrorBox, PageTitle, Spinner, useLoad, useToast } from '../../components/ui'
import FieldForm from '../../components/FieldForm'

/** Yeni arazi veya mevcut arazinin sınırını/ bilgilerini düzenleme. */
export default function FieldEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const field = useLoad(() => (id ? fieldsApi.get(id) : Promise.resolve(null)), [id])
  const [saving, setSaving] = useState(false)

  const save = async (dto) => {
    setSaving(true)
    try {
      const r = id ? await fieldsApi.update(id, dto) : await fieldsApi.create(dto)
      toast(r.message); navigate(`/arazi/${r.data.id}`)
    } catch (e) { toast(e.message, 'error') } finally { setSaving(false) }
  }
  if (field.loading) return <Spinner />
  if (field.error) return <ErrorBox error={field.error} />
  const f = field.data

  return (
    <div className="lg:-mx-16">
      <Link to={id ? `/arazi/${id}` : '/araziler'} className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" /> {id ? f.name : 'Araziler'}</Link>
      <PageTitle title={id ? 'Araziyi düzenle' : 'Yeni arazi'} sub="Haritada arazinizin köşelerine sırayla dokunun. Alan otomatik hesaplanır." />
      <FieldForm initial={f ?? undefined} onSubmit={save} saving={saving} center={f ? [f.latitude, f.longitude] : undefined} />
    </div>
  )
}
