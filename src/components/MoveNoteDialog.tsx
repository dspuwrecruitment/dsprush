import { useState } from 'react'

/** Asks the SVP why someone is being moved. A note is required. */
export function MoveNoteDialog({
  name,
  direction,
  onCancel,
  onSubmit,
}: {
  name: string
  direction: 'up' | 'down'
  onCancel: () => void
  onSubmit: (note: string) => Promise<void>
}) {
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    if (!note.trim()) {
      setError('Add a short note explaining the move.')
      return
    }
    setSaving(true)
    try {
      await onSubmit(note.trim())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setSaving(false)
    }
  }

  return (
    <>
      <div className="d-dim" onMouseDown={onCancel} />
      <div className="d-dialog" role="dialog" aria-modal="true">
        <div style={{ padding: '22px 28px 0' }}>
          <div className="d-lbl">{direction === 'down' ? 'Move down' : 'Move up'}</div>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
            {direction === 'up' ? `Move ${name} up one spot` : `Move ${name} out of the process`}
          </h2>
          <p className="d-muted" style={{ marginTop: 8, lineHeight: 1.5 }}>
            {direction === 'down' ? 'They go to the Moved Down list at the bottom and are no longer compared with anyone else. ' : ''}
            Why are you moving them? This note is saved and shown on Holistic Review.
          </p>
        </div>
        <div style={{ margin: '18px 28px 0' }}>
          <label className="d-lbl" htmlFor="move-note" style={{ display: 'block', marginBottom: 7 }}>
            Note <span style={{ textTransform: 'none', letterSpacing: 0 }}>(required)</span>
          </label>
          <textarea
            id="move-note"
            autoFocus
            rows={4}
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              setError('')
            }}
            placeholder="Reason for the move"
            style={{ width: '100%', padding: '10px 12px', lineHeight: 1.5, resize: 'vertical' }}
          />
          {error && <p style={{ color: 'var(--danger)', marginTop: 6 }}>{error}</p>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '20px 28px 24px' }}>
          <button className="d-btn" onClick={onCancel}>
            Cancel
          </button>
          <button className="d-btn p" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : direction === 'down' ? 'Move out' : 'Move up'}
          </button>
        </div>
      </div>
    </>
  )
}

export function MoveButtons({ index, onMove }: { index: number; onMove: (direction: 'up' | 'down') => void }) {
  return (
    <span style={{ display: 'inline-flex' }}>
      <button
        className="d-btn sm"
        aria-label="Move up"
        title="Move up one spot"
        disabled={index === 0}
        onClick={(e) => {
          e.stopPropagation()
          onMove('up')
        }}
        style={{ padding: '2px 8px' }}
      >
        ▲
      </button>
      <button
        className="d-btn sm"
        aria-label="Move down (out of the process)"
        title="Move down: out of the process"
        onClick={(e) => {
          e.stopPropagation()
          onMove('down')
        }}
        style={{ padding: '2px 8px', marginLeft: -1 }}
      >
        ▼
      </button>
    </span>
  )
}

export function CutLineInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [draft, setDraft] = useState(String(value))
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setDraft(String(value))
  }
  function commit() {
    const n = parseInt(draft, 10)
    if (n > 0 && n !== value) onChange(n)
    else setDraft(String(value))
  }
  return (
    <label className="d-muted" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
      Cut line after
      <input
        className="d-mono"
        value={draft}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        inputMode="numeric"
        style={{ width: 52, textAlign: 'center', padding: '4px 6px', fontWeight: 500 }}
      />
    </label>
  )
}

export function CutLineRow({ colSpan, cut }: { colSpan: number; cut: number }) {
  return (
    <tr>
      <td colSpan={colSpan} style={{ padding: 0, border: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 0', borderTop: '2px solid var(--fg)', borderBottom: '2px solid var(--fg)' }}>
          <span className="d-lbl" style={{ fontWeight: 600, color: 'var(--fg)', whiteSpace: 'nowrap', paddingLeft: 12 }}>
            ━━ Cut line · top {cut} advance
          </span>
          <span style={{ flex: 1, height: 1, background: 'var(--field-border)' }} />
        </div>
      </td>
    </tr>
  )
}

export function OutRow({ colSpan }: { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} style={{ padding: 0, border: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 12px', marginTop: 10, borderTop: '1px solid var(--fg)' }}>
          <span className="d-lbl" style={{ fontWeight: 600 }}>
            Moved down · out of the process
          </span>
          <span style={{ flex: 1, height: 1, background: 'var(--rule2)' }} />
        </div>
      </td>
    </tr>
  )
}

export function RestoreButton({ onRestore }: { onRestore: () => void }) {
  return (
    <button
      className="d-link"
      onClick={(e) => {
        e.stopPropagation()
        onRestore()
      }}
    >
      Restore
    </button>
  )
}
