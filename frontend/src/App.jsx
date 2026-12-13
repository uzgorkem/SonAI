import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { ToastProvider } from './components/ui'
import Layout from './components/Layout'
import Login from './pages/Login'
import FarmerHome from './pages/farmer/FarmerHome'
import FieldDetail from './pages/shared/FieldDetail'
import WeatherPage from './pages/farmer/WeatherPage'
import Calculators from './pages/farmer/Calculators'
import AiDiagnose from './pages/farmer/AiDiagnose'
import AskPage from './pages/farmer/AskPage'
import Community from './pages/shared/Community'
import Guide from './pages/shared/Guide'
import EngineerMap from './pages/engineer/EngineerMap'
import EngineerQuestions from './pages/engineer/EngineerQuestions'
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

export default function App() {
  const { user, isEngineer } = useAuth()
  if (!user) return <ToastProvider><Login /></ToastProvider>

  return (
    <ToastProvider>
      <Routes>
        <Route element={<Layout />}>
          {isEngineer ? (
            <>
              <Route index element={<Dashboard />} />
              <Route path="harita" element={<EngineerMap />} />
              <Route path="sorular" element={<EngineerQuestions />} />
              <Route path="uyarilar" element={<EngineerAlerts />} />
              <Route path="ai" element={<AiResults />} />
              <Route path="topluluk" element={<Community />} />
              <Route path="receteler/yeni" element={<PrescriptionNew />} />
              <Route path="denetim" element={<AuditLog />} />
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
              <Route path="danis" element={<AskPage />} />
            </>
          )}
          <Route path="mesajlar" element={<Messages />} />
          <Route path="mesajlar/:id" element={<Messages />} />
          <Route path="arazi/:id" element={<FieldDetail />} />
          <Route path="arazi/:id/karne" element={<Scorecard />} />
          <Route path="receteler" element={<Prescriptions />} />
          <Route path="receteler/:id" element={<PrescriptionDetail />} />
          <Route path="katalog" element={<Catalog />} />
          <Route path="depo" element={<Stock />} />
          <Route path="mahsuller" element={<Crops />} />
          <Route path="profil" element={<Profile />} />
          <Route path="rehber" element={<Guide />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  )
}
