import { Bot } from 'lucide-react'
import { aiApi } from '../../api/services'
import { Empty, PageTitle, Spinner, useLoad } from '../../components/ui'
import AiResultCard from '../../components/AiResultCard'

export default function AiResults() {
  const list = useLoad(aiApi.list)
  return (
    <div className="space-y-3">
      <PageTitle icon={Bot} title="AI analiz sonuçları" sub="Çiftçilerin fotoğrafla yaptığı tüm sorgular" />
      {list.loading ? <Spinner /> : list.data?.length ? (
        <div className="grid gap-3 md:grid-cols-2">{list.data.map((a) => <AiResultCard key={a.id} a={a} showFarmer />)}</div>
      ) : <Empty title="Henüz analiz yok" />}
    </div>
  )
}
