import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { ToastProvider } from './components/ui'
import Layout from './components/Layout'
import LangSwitch from './components/LangSwitch'
import Login from './pages/Login'
import FarmerHome from './pages/farmer/FarmerHome'
import FieldDetail from './pages/shared/FieldDetail'
import FieldHealth from './pages/shared/FieldHealth'
import FieldHealthOverview from './pages/engineer/FieldHealthOverview'
import WeatherPage from './pages/farmer/WeatherPage'
import Calculators from './pages/farmer/Calculators'
import AiDiagnose from './pages/farmer/AiDiagnose'
import Guide from './pages/shared/Guide'
import EngineerMap from './pages/engineer/EngineerMap'
import EngineerAlerts from './pages/engineer/EngineerAlerts'
import AiResults from './pages/engineer/AiResults'
import Dashboard from './pages/shared/Dashboard'
import Prescriptions from './pages/rx/Prescriptions'
import PrescriptionNew from './pages/rx/PrescriptionNew'
import PrescriptionDetail from './pages/rx/PrescriptionDetail'
import Catalog from './pages/rx/Catalog'
import Stock from './pages/rx/Stock'
import Scorecard from './pages/rx/Scorecard'
import AuditLog from './pages/rx/AuditLog'
import FieldEditor from './pages/farmer/FieldEditor'
import Crops from './pages/farmer/Crops'
import Profile from './pages/shared/Profile'
import Messages from './pages/shared/Messages'
import Engineers from './pages/follow/Engineers'
import MyFarmers from './pages/follow/MyFarmers'
import Applications from './pages/engineer/Applications'
import Forum from './pages/forum/Forum'
import ForumCategory from './pages/forum/Category'
import ForumTopic from './pages/forum/Topic'
import AdminHome from './pages/admin/AdminHome'
import AdminCategories from './pages/admin/Categories'
import AdminUsers from './pages/admin/Users'
import AdminSupportPrograms from './pages/admin/SupportPrograms'
import Calendar from './pages/plan/Calendar'
import Supports from './pages/plan/Supports'

export default function App() {
  const { user, isEngineer, isAdmin } = useAuth()
  if (!user) return <ToastProvider><div className="fixed right-3 top-3 z-50 rounded-xl bg-white/90 p-1 shadow-sm ring-1 ring-zinc-200"><LangSwitch /></div><Login /></ToastProvider>

  return (
    <ToastProvider>
      <Routes>
        {isAdmin ? (
        <Route element={<Layout />}>
          <Route index element={<AdminHome />} />
          <Route path="yonetim/kategoriler" element={<AdminCategories />} />
          <Route path="yonetim/kullanicilar" element={<AdminUsers />} />
          <Route path="yonetim/destekler" element={<AdminSupportPrograms />} />
          <Route path="destekler/:id" element={<Supports />} />
          <Route path="topluluk" element={<Forum />} />
          <Route path="topluluk/k/:id" element={<ForumCategory />} />
          <Route path="topluluk/konu/:id" element={<ForumTopic />} />
          <Route path="profil" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        ) : (
        <Route element={<Layout />}>
          {isEngineer ? (
            <>
              <Route index element={<Dashboard />} />
              <Route path="harita" element={<EngineerMap />} />
              <Route path="tarla-sagligi" element={<FieldHealthOverview />} />
              <Route path="uyarilar" element={<EngineerAlerts />} />
              <Route path="ai" element={<AiResults />} />
              <Route path="receteler/yeni" element={<PrescriptionNew />} />
              <Route path="denetim" element={<AuditLog />} />
              <Route path="ciftcilerim" element={<MyFarmers />} />
              <Route path="uygulamalar" element={<Applications />} />
            </>
          ) : (
            <>
              <Route index element={<Dashboard />} />
              <Route path="araziler" element={<FarmerHome />} />
              <Route path="araziler/yeni" element={<FieldEditor />} />
              <Route path="arazi/:id/duzenle" element={<FieldEditor />} />
              <Route path="hava" element={<WeatherPage />} />
              <Route path="hesapla" element={<Calculators />} />
              <Route path="ai" element={<AiDiagnose />} />
              <Route path="muhendisler" element={<Engineers />} />
              <Route path="danis" element={<Navigate to="/topluluk" replace />} />
              <Route path="sigorta" element={<Supports key="sigorta" tab="sigorta" />} />
            </>
          )}
          <Route path="mesajlar" element={<Messages />} />
          <Route path="topluluk" element={<Forum />} />
          <Route path="topluluk/k/:id" element={<ForumCategory />} />
          <Route path="topluluk/konu/:id" element={<ForumTopic />} />
          <Route path="mesajlar/:id" element={<Messages />} />
          <Route path="arazi/:id" element={<FieldDetail />} />
          <Route path="arazi/:id/karne" element={<Scorecard />} />
          <Route path="arazi/:id/saglik" element={<FieldHealth />} />
          <Route path="receteler" element={<Prescriptions />} />
          <Route path="receteler/:id" element={<PrescriptionDetail />} />
          <Route path="katalog" element={<Catalog />} />
          <Route path="depo" element={<Stock />} />
          <Route path="mahsuller" element={<Crops />} />
          <Route path="profil" element={<Profile />} />
          <Route path="rehber" element={<Guide />} />
          <Route path="takvim" element={<Calendar />} />
          <Route path="destekler" element={<Supports key="destek" />} />
          <Route path="destekler/:id" element={<Supports />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        )}
      </Routes>
    </ToastProvider>
  )
}
