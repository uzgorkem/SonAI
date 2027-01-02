import { useAuth } from '../../context/AuthContext'
import { PageTitle } from '../../components/ui'
import CropList from '../../components/CropList'

/** Mahsul yönetimi: arazilere bağlı ekim ve tahmini hasat kayıtları. */
export default function Crops() {
  const { isEngineer } = useAuth()
  return (
    <div>
      <PageTitle title="Mahsuller" sub={isEngineer ? 'Çiftçilerin arazilerindeki ekili ürünler' : 'Arazilerinizdeki ekili ürünler. En son ekilen mahsul arazinin güncel ürünü olur.'} />
      <CropList editable={!isEngineer} />
    </div>
  )
}
