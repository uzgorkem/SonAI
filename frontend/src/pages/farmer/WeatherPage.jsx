import { useState } from 'react'
import { CloudSun } from 'lucide-react'
import { fieldsApi } from '../../api/services'
import { Empty, PageTitle, Select, Spinner, useLoad } from '../../components/ui'
import WeatherPanel from '../../components/WeatherPanel'

export default function WeatherPage() {
  const fields = useLoad(fieldsApi.list)
  const [sel, setSel] = useState('')
  if (fields.loading) return <Spinner />
  const id = sel || fields.data?.[0]?.id
  return (
    <div>
      <PageTitle icon={CloudSun} title="Hava durumu" sub="Son 14 gün, 7 günlük tahmin ve tarım uyarıları" />
      {!id ? <Empty title="Önce bir arazi ekleyin" /> : (
        <>
          <Select label="Arazi" value={id} onChange={(e) => setSel(e.target.value)} className="mb-4">
            {fields.data.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.crop})</option>)}
          </Select>
          <WeatherPanel fieldId={id} />
        </>
      )}
    </div>
  )
}
