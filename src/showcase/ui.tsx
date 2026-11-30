import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

// ---------- Theme ----------

export type Theme = 'light' | 'dark'
const ThemeCtx = createContext<{ theme: Theme; toggle: () => void }>({ theme: 'light', toggle: () => {} })
export const useTheme = () => useContext(ThemeCtx)

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('sc-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // storage can be blocked; fall through to the system preference
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    try {
      localStorage.setItem('sc-theme', theme)
    } catch {
      // not critical
    }
    const prev = document.body.style.backgroundColor
    document.body.style.backgroundColor = theme === 'dark' ? '#0e0e0f' : '#fafaf9'
    return () => {
      document.body.style.backgroundColor = prev
    }
  }, [theme])

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  return (
    <ThemeCtx.Provider value={{ theme, toggle }}>
      <div className="sc" data-theme={theme}>
        {children}
      </div>
    </ThemeCtx.Provider>
  )
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className="sc-btn ghost icon"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={{ position: 'relative' }}
    >
      <span className="sc-theme-icon" style={{ opacity: dark ? 0 : 1, rotate: dark ? '-60deg' : '0deg', scale: dark ? '0.7' : '1', width: 18, height: 18 }}>
        <Icon name="moon" />
      </span>
      <span className="sc-theme-icon" style={{ opacity: dark ? 1 : 0, rotate: dark ? '0deg' : '60deg', scale: dark ? '1' : '0.7', width: 18, height: 18 }}>
        <Icon name="sun" />
      </span>
    </button>
  )
}

// ---------- Icons ----------

const PATHS = {
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4',
  moon: 'M20 14.2A8 8 0 019.8 4a8 8 0 1010.2 10.2z',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  chevron: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  x: 'M6 6l12 12M18 6L6 18',
  dots: 'M6 12h.01M12 12h.01M18 12h.01',
  upload: 'M12 15V4M12 4L8 8M12 4l4 4M4 15v4a1 1 0 001 1h14a1 1 0 001-1v-4',
  back: 'M15 6l-6 6 6 6',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 20a7 7 0 0114 0',
} as const

export function Icon({ name, size = 16 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'dots' ? 2.6 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={{ width: '100%', height: '100%', maxWidth: size, maxHeight: size }}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

// ---------- Presence (exits are shorter than entrances) ----------

export function usePresence(open: boolean, exitMs = 150) {
  const [mounted, setMounted] = useState(open)
  useEffect(() => {
    if (open) {
      setMounted(true)
      return
    }
    const t = setTimeout(() => setMounted(false), exitMs)
    return () => clearTimeout(t)
  }, [open, exitMs])
  return { mounted: open || mounted, closing: !open && mounted }
}

function Portal({ children }: { children: ReactNode }) {
  const { theme } = useTheme()
  return createPortal(
    <div className="sc sc-portal" data-theme={theme}>
      {children}
    </div>,
    document.body,
  )
}

function useEscape(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, onClose])
}

// ---------- Menu / popover ----------

export interface MenuItem {
  label: string
  onSelect: () => void
  hint?: string
  danger?: boolean
  disabled?: boolean
}

export function Menu({
  trigger,
  items,
  align = 'left',
  className = 'sc-btn',
  ariaLabel,
  empty = 'Nothing to choose',
}: {
  trigger: ReactNode
  items: MenuItem[]
  align?: 'left' | 'right'
  className?: string
  ariaLabel?: string
  empty?: string
}) {
  const [open, setOpen] = useState(false)
  const { mounted, closing } = usePresence(open)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useEscape(open, close)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const style: CSSProperties = {
    top: 'calc(100% + 6px)',
    transformOrigin: align === 'right' ? 'top right' : 'top left',
    ...(align === 'right' ? { right: 0 } : { left: 0 }),
  }

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }} onClick={(e) => e.stopPropagation()}>
      <button type="button" className={className} aria-haspopup="menu" aria-expanded={open} aria-label={ariaLabel} onClick={() => setOpen((o) => !o)}>
        {trigger}
      </button>
      {mounted && (
        <div role="menu" className="sc-pop" data-closing={closing || undefined} style={style}>
          {items.length === 0 && <p className="sc-muted" style={{ padding: '8px 10px', fontSize: 13 }}>{empty}</p>}
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={`sc-item${item.danger ? ' danger' : ''}`}
              disabled={item.disabled}
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
            >
              <span>{item.label}</span>
              {item.hint && <small>{item.hint}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- Sheet & dialog ----------

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  const { mounted, closing } = usePresence(open)
  useEscape(open, onClose)
  if (!mounted) return null
  return (
    <Portal>
      <div className="sc-overlay" data-closing={closing || undefined} onMouseDown={onClose} />
      <aside className="sc-sheet" data-closing={closing || undefined} role="dialog" aria-modal="true" aria-label={title}>
        <header style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '20px 24px 16px', borderBottom: '1px solid var(--sc-line)' }}>
          <div style={{ minWidth: 0 }}>
            <h2 className="sc-h2" style={{ fontSize: 17 }}>{title}</h2>
            {subtitle && <div className="sc-muted" style={{ marginTop: 2 }}>{subtitle}</div>}
          </div>
          <button type="button" className="sc-btn ghost icon sm" onClick={onClose} aria-label="Close" style={{ width: 28 }}>
            <Icon name="x" />
          </button>
        </header>
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>{children}</div>
        {footer && <footer style={{ padding: '14px 24px', borderTop: '1px solid var(--sc-line)', display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>{footer}</footer>}
      </aside>
    </Portal>
  )
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  const { mounted, closing } = usePresence(open)
  useEscape(open, onClose)
  if (!mounted) return null
  return (
    <Portal>
      <div className="sc-overlay" data-closing={closing || undefined} onMouseDown={onClose} />
      <div className="sc-dialog" data-closing={closing || undefined} role="dialog" aria-modal="true" aria-label={title}>
        <div style={{ padding: '20px 24px 8px' }}>
          <h2 className="sc-h2" style={{ fontSize: 17 }}>{title}</h2>
        </div>
        <div style={{ padding: '8px 24px 20px', overflowY: 'auto' }}>{children}</div>
        {footer && <div style={{ padding: '14px 24px', borderTop: '1px solid var(--sc-line)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>{footer}</div>}
      </div>
    </Portal>
  )
}

// Two-step destructive button: first press arms it, second confirms.
export function ConfirmButton({ label, confirmLabel = 'Confirm', onConfirm, className = 'sc-btn danger sm' }: { label: string; confirmLabel?: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <button
      type="button"
      className={className}
      onClick={(e) => {
        e.stopPropagation()
        if (armed) {
          setArmed(false)
          onConfirm()
        } else setArmed(true)
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}

// ---------- Toasts ----------

type Toast = { id: number; msg: string; tone: 'ok' | 'error'; closing?: boolean }
const ToastCtx = createContext<(msg: string, tone?: 'ok' | 'error') => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((msg: string, tone: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random()
    setItems((p) => [...p.slice(-2), { id, msg, tone }])
    setTimeout(() => setItems((p) => p.map((t) => (t.id === id ? { ...t, closing: true } : t))), 3200)
    setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), 3360)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <Portal>
        <div className="sc-toasts" aria-live="polite">
          {items.map((t) => (
            <div key={t.id} className="sc-toast" data-tone={t.tone} data-closing={t.closing || undefined}>
              {t.msg}
            </div>
          ))}
        </div>
      </Portal>
    </ToastCtx.Provider>
  )
}

// ---------- Small pieces ----------

export const stagger = (i: number): CSSProperties => ({ ['--i' as string]: i }) as CSSProperties

export function Rating({ value, onChange, label }: { value: number | null; onChange: (n: number) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="sc-rate">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(n)}>
          {n}
        </button>
      ))}
    </div>
  )
}

export function Ring({ value, max, size = 28, done }: { value: number; max: number; size?: number; done?: boolean }) {
  const r = (size - 4) / 2
  const c = 2 * Math.PI * r
  const f = max > 0 ? Math.min(1, value / max) : 0
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ flex: 'none' }} className={done ? 'sc-settle' : undefined}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--sc-line)" strokeWidth="2.5" />
      <circle
        className="sc-ring-fg"
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={done ? 'var(--sc-pos)' : 'var(--sc-accent)'}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - f)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      {done && (
        <path d={`M${size * 0.32} ${size * 0.52}l${size * 0.12} ${size * 0.12} ${size * 0.24}-${size * 0.26}`} fill="none" stroke="var(--sc-pos)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, flex: 'none', borderRadius: 999, background: 'var(--sc-raised)', border: '1px solid var(--sc-line)', color: 'var(--sc-muted)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.36, fontWeight: 600 }}
    >
      {initials || '?'}
    </span>
  )
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
      <div style={{ minWidth: 0, maxWidth: 560 }}>
        {eyebrow && <p className="sc-eyebrow" style={{ marginBottom: 6 }}>{eyebrow}</p>}
        <h1 className="sc-h1">{title}</h1>
        {description && <p className="sc-muted" style={{ marginTop: 6 }}>{description}</p>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="sc-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
      <p className="sc-h2">{title}</p>
      <p className="sc-muted" style={{ margin: '6px auto 16px', maxWidth: 380 }}>{body}</p>
      {action}
    </div>
  )
}

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 300 }}>
      <span style={{ position: 'absolute', left: 11, top: 10, width: 16, height: 16, color: 'var(--sc-faint)' }}>
        <Icon name="search" />
      </span>
      <input className="sc-input" style={{ paddingLeft: 34 }} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  )
}

export function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setMatch(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return match
}
