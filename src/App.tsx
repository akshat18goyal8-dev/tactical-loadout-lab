import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { GameDataProvider } from './context/GameDataContext'
import { ToastProvider } from './context/ToastContext'
import { CommunityPage } from './pages/CommunityPage'
import { GambleRoulettePage } from './pages/GambleRoulettePage'
import { HomeDashboard } from './pages/HomeDashboard'
import { ValorantLabPage } from './pages/ValorantLabPage'
import { ValorantNewsPage } from './pages/ValorantNewsPage'

export function App() {
  return (
    <ToastProvider>
      <GameDataProvider>
        <HashRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<HomeDashboard />} />
              <Route path="/roulette" element={<GambleRoulettePage />} />
              <Route path="/lab" element={<ValorantLabPage />} />
              <Route path="/news" element={<ValorantNewsPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </HashRouter>
      </GameDataProvider>
    </ToastProvider>
  )
}

export default App
