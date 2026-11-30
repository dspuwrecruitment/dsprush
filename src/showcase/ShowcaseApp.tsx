import { useState, type FormEvent } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { DEMO_PASSWORD, isDemoUnlocked, unlockDemo } from '../lib/auth'
import './showcase.css'
import { ShowcaseDataProvider } from './data'
import { ThemeProvider, ThemeToggle, ToastProvider, Icon } from './ui'
import { OverviewPage } from './pages/Overview'
import { ApplicationsPage } from './pages/Applications'
import { MembersPage } from './pages/Members'
import { ReviewPage } from './pages/Review'
import { RankingsPage } from './pages/Rankings'
import { InterviewsPage } from './pages/Interviews'
import { HolisticPage } from './pages/Holistic'

const NAV: { group: string; items: { to: string; label: string; end?: boolean }[] }[] = [
  { group: 'Overview', items: [{ to: '/showcase', label: 'Overview', end: true }] },
  {
    group: 'Setup',
    items: [
      { to: '/showcase/applications', label: 'Applications' },
      { to: '/showcase/members', label: 'Committee' },
    ],
  },
  {
    group: 'Review',
    items: [
      { to: '/showcase/review', label: 'Reviewer view' },
      { to: '/showcase/rankings', label: 'Rankings' },
    ],
  },
  {
    group: 'Interviews',
    items: [
      { to: '/showcase/interviews', label: 'Record feedback' },
      { to: '/showcase/holistic', label: 'Holistic review' },
    ],
  },
]

export default function ShowcaseRoot() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Gate>
          <ShowcaseDataProvider>
            <Shell />
          </ShowcaseDataProvider>
        </Gate>
      </ToastProvider>
    </ThemeProvider>
  )
}

function Gate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(isDemoUnlocked)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (value === DEMO_PASSWORD) {
      unlockDemo()
      setUnlocked(true)
    } else setError(true)
  }

  if (unlocked) return <>{children}</>
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <form onSubmit={submit} className="sc-page" style={{ width: '100%', maxWidth: 340 }}>
        <p className="sc-eyebrow" style={{ marginBottom: 8 }}>DSP Rush</p>
        <h1 className="sc-h1" style={{ marginBottom: 6 }}>Recruitment preview</h1>
        <p className="sc-muted" style={{ marginBottom: 20 }}>Enter the preview password to continue.</p>
        <input
          className="sc-input"
          type="password"
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError(false)
          }}
          placeholder="Password"
          aria-label="Password"
          aria-invalid={error}
        />
        {error && <p style={{ color: 'var(--sc-neg)', fontSize: 13, marginTop: 8 }}>That password isn&apos;t right.</p>}
        <button className="sc-btn primary" style={{ width: '100%', marginTop: 12, height: 38 }} type="submit">
          Continue
        </button>
      </form>
    </div>
  )
}

function Shell() {
  const location = useLocation()
  return (
    <>
      <header className="sc-top">
        <Link to="/showcase" style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontWeight: 650, letterSpacing: '-0.01em', fontSize: 15 }}>DSP Rush</span>
          <span className="sc-muted" style={{ fontSize: 13 }}>Recruitment</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Link to="/" className="sc-btn ghost sm">
            <span style={{ width: 14, height: 14 }}><Icon name="back" size={14} /></span>
            Exit preview
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <div className="sc-shell">
        <nav className="sc-nav" aria-label="Sections">
          {NAV.map((g) => (
            <div key={g.group} style={{ display: 'contents' }}>
              <p className="sc-eyebrow sc-nav-group">{g.group}</p>
              {g.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `sc-nav-link${isActive ? ' active' : ''}`}>
                  <span className="dot" />
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <main className="sc-main">
          <div key={location.pathname} className="sc-page">
            <Routes>
              <Route index element={<OverviewPage />} />
              <Route path="applications" element={<ApplicationsPage />} />
              <Route path="members" element={<MembersPage />} />
              <Route path="review" element={<ReviewPage />} />
              <Route path="rankings" element={<RankingsPage />} />
              <Route path="interviews" element={<InterviewsPage />} />
              <Route path="holistic" element={<HolisticPage />} />
              <Route path="*" element={<Navigate to="/showcase" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </>
  )
}
