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
            </>
          ) : (
            <>
              <Route index element={<Dashboard />} />
              <Route path="araziler" element={<FarmerHome />} />
              <Route path="hava" element={<WeatherPage />} />
              <Route path="hesapla" element={<Calculators />} />
              <Route path="ai" element={<AiDiagnose />} />
              <Route path="danis" element={<AskPage />} />
            </>
          )}
          <Route path="arazi/:id" element={<FieldDetail />} />
          <Route path="rehber" element={<Guide />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  )
}
