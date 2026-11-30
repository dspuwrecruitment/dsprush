import { useState, type FormEvent, type ReactNode } from 'react'
import { DEMO_PASSWORD, isDemoUnlocked, unlockDemo } from '../lib/auth'
import { ThemeProvider, ThemeToggle } from './Theme'

/** Password gate plus the DSP theme for every showcase screen. */
export function DspFrame({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <Gate>{children}</Gate>
    </ThemeProvider>
  )
}

function Gate({ children }: { children: ReactNode }) {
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
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: 52, padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
        <ThemeToggle />
      </div>
      <form onSubmit={submit} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 28px 80px', width: '100%', maxWidth: 420, margin: '0 auto' }}>
        <div className="d-lbl">Delta Sigma Pi</div>
        <h1 style={{ fontSize: 32, fontWeight: 600, marginTop: 8 }}>DSP Rush</h1>
        <p className="d-muted" style={{ marginTop: 8 }}>Enter the access code to continue.</p>
        <div style={{ marginTop: 28, borderTop: '2px solid var(--fg)', paddingTop: 18 }}>
          <label className="d-lbl" htmlFor="code" style={{ display: 'block', marginBottom: 8 }}>
            Access code
          </label>
          <input
            id="code"
            className="d-input"
            style={{ width: '100%', height: 46 }}
            type="password"
            autoFocus
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setError(false)
            }}
          />
          {error && <p style={{ color: 'var(--danger)', marginTop: 8 }}>That code isn&apos;t right.</p>}
          <button type="submit" className="d-btn p" style={{ width: '100%', height: 46, marginTop: 14 }}>
            Enter
          </button>
        </div>
      </form>
      <div className="d-lbl" style={{ padding: '0 28px 28px', textAlign: 'center' }}>
        Members only
      </div>
    </div>
  )
}
