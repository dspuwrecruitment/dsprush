import { HashRouter, Routes, Route } from 'react-router-dom'
import { PasswordGate } from './components/PasswordGate'
import { MainApp } from './pages/MainApp'
import { AdminApp } from './pages/AdminApp'
import { AdminTestApp } from './pages/AdminTestApp'
import { DspFrame } from './showcase/DspGate'
import { ShowcaseInterviewRoute, ShowcasePicker, ShowcaseRcRoute } from './pages/ShowcasePicker'
import { APP_PASSWORD, ADMIN_PASSWORD, isAppUnlocked, unlockApp, isAdminUnlocked, unlockAdmin } from './lib/auth'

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
        {[
          ['/showcase', <ShowcasePicker />],
          ['/rc-test', <ShowcaseRcRoute />],
          ['/interview-test', <ShowcaseInterviewRoute />],
          ['/admin-test', <AdminTestApp />],
        ].map(([path, page]) => (
          <Route key={path as string} path={path as string} element={<DspFrame>{page as React.ReactNode}</DspFrame>} />
        ))}
      </Routes>
    </HashRouter>
  )
}
