import { HashRouter, Routes, Route } from 'react-router-dom'
import { PasswordGate } from './components/PasswordGate'
import { MainApp } from './pages/MainApp'
import { AdminApp } from './pages/AdminApp'
import { AdminTestApp } from './pages/AdminTestApp'
import ShowcaseApp from './showcase/ShowcaseApp'
import { APP_PASSWORD, ADMIN_PASSWORD, isAppUnlocked, unlockApp, isAdminUnlocked, unlockAdmin, DEMO_PASSWORD, isDemoUnlocked, unlockDemo } from './lib/auth'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route
          path="/"
          element={
            <PasswordGate
              key="app-gate"
              title="DSP Rush"
              subtitle="Enter the access code to continue"
              correctPassword={APP_PASSWORD}
              isUnlocked={isAppUnlocked}
              onUnlock={unlockApp}
            >
              <MainApp />
            </PasswordGate>
          }
        />
        <Route
          path="/admin"
          element={
            <PasswordGate
              key="admin-gate"
              title="SVP View"
              subtitle="Admin access only"
              correctPassword={ADMIN_PASSWORD}
              isUnlocked={isAdminUnlocked}
              onUnlock={unlockAdmin}
            >
              <AdminApp />
            </PasswordGate>
          }
        />
        <Route path="/showcase/*" element={<ShowcaseApp />} />
        <Route
          path="/admin-test"
          element={
            <PasswordGate
              key="admin-test-gate"
              title="Test SVP View"
              subtitle="Test access only"
              correctPassword={DEMO_PASSWORD}
              isUnlocked={isDemoUnlocked}
              onUnlock={unlockDemo}
            >
              <AdminTestApp />
            </PasswordGate>
          }
        />
      </Routes>
    </HashRouter>
  )
}
