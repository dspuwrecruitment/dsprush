import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import './theme.css'

export type Theme = 'light' | 'dark'
interface ThemeValue {
  theme: Theme
  toggle: () => void
}

const ThemeCtx = createContext<ThemeValue | null>(null)
export const useTheme = () => useContext(ThemeCtx)

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('dsp-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // storage can be blocked; fall back to the system setting
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Wraps a screen in the DSP design and owns light/dark. Nested uses reuse the outer provider. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const outer = useContext(ThemeCtx)
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    if (outer) return
    try {
      localStorage.setItem('dsp-theme', theme)
    } catch {
      // not critical
    }
    const prev = document.body.style.backgroundColor
    document.body.style.backgroundColor = theme === 'dark' ? '#0e1115' : '#ffffff'
    return () => {
      document.body.style.backgroundColor = prev
    }
  }, [theme, outer])

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  if (outer) return <>{children}</>
  return (
    <ThemeCtx.Provider value={{ theme, toggle }}>
      <div className="dsp" data-theme={theme}>
        {children}
      </div>
    </ThemeCtx.Provider>
  )
}

export function ThemeToggle() {
  const t = useTheme()
  if (!t) return null
  return (
    <button className="d-btn sm d-mono" onClick={t.toggle} aria-label={`Switch to ${t.theme === 'dark' ? 'light' : 'dark'} mode`}>
      {t.theme === 'dark' ? 'DARK' : 'LIGHT'}
    </button>
  )
}

export function useWide(minWidth = 1000) {
  const query = `(min-width: ${minWidth}px)`
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return wide
}
