import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import MainLayout from './components/MainLayout'
import ApisPage from './pages/ApisPage'
import TestCasesPage from './pages/TestCasesPage'
import ExecutionsPage from './pages/ExecutionsPage'
import SettingsPage from './pages/SettingsPage'
import AgentPage from './pages/AgentPage'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Navigate to="/apis" replace />} />
          <Route path="apis" element={<ApisPage />} />
          <Route path="test-cases" element={<TestCasesPage />} />
          <Route path="executions" element={<ExecutionsPage />} />
          <Route path="agent" element={<AgentPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
