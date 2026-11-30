import { HashRouter, Routes, Route } from 'react-router-dom'
import { PasswordGate } from './components/PasswordGate'
import { MainApp } from './pages/MainApp'
import { AdminApp } from './pages/AdminApp'
import { AdminTestApp } from './pages/AdminTestApp'
import { ShowcaseInterviewRoute, ShowcasePicker, ShowcaseRcRoute } from './pages/ShowcasePicker'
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
        {[
          ['/showcase', <ShowcasePicker />],
          ['/rc-test', <ShowcaseRcRoute />],
          ['/interview-test', <ShowcaseInterviewRoute />],
        ].map(([path, page]) => (
          <Route
            key={path as string}
            path={path as string}
            element={
              <PasswordGate
                key={`gate-${path as string}`}
                title="Recruitment Preview"
                subtitle="Preview access only"
                correctPassword={DEMO_PASSWORD}
                background="bg-black"
                isUnlocked={isDemoUnlocked}
                onUnlock={unlockDemo}
              >
                {page as React.ReactNode}
              </PasswordGate>
            }
          />
        ))}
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
