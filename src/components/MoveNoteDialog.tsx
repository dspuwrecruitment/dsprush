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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md bg-white rounded-xl border border-zinc-200 shadow-lg p-5 flex flex-col gap-3">
        <h3 className="text-base font-semibold text-zinc-900">
          {direction === 'up' ? `Move ${name} up one spot` : `Move ${name} out of the process`}
        </h3>
        <p className="text-sm text-zinc-500">
          {direction === 'down'
            ? 'They go to the Moved Down list at the bottom and are no longer compared with anyone else. '
            : ''}
          Why are you moving them? This note is saved and shown on Holistic Review.
        </p>
        <textarea
          autoFocus
          value={note}
          onChange={(e) => {
            setNote(e.target.value)
            setError('')
          }}
          rows={4}
          placeholder="Reason for the move"
          className="w-full rounded-lg border border-zinc-300 p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-3.5 py-2 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-700">
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Move'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function MoveButtons({ index, onMove }: { index: number; onMove: (direction: 'up' | 'down') => void }) {
  const base = 'w-7 h-7 rounded border border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-white'
  return (
    <span className="inline-flex gap-1">
      <button
        aria-label="Move up"
        disabled={index === 0}
        onClick={(e) => {
          e.stopPropagation()
          onMove('up')
        }}
        className={base}
      >
        ▲
      </button>
      <button
        aria-label="Move down (out of the process)"
        title="Move down: out of the process"
        onClick={(e) => {
          e.stopPropagation()
          onMove('down')
        }}
        className={base}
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
    <label className="flex items-center gap-2 text-sm text-zinc-600">
      Cut line after
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        inputMode="numeric"
        className="w-16 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-center text-sm outline-none focus:ring-2 focus:ring-indigo-600"
      />
    </label>
  )
}

export function CutLineRow({ colSpan, cut }: { colSpan: number; cut: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-0">
        <div className="flex items-center gap-3 bg-red-50 border-y-2 border-red-400 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-red-600">
          Cut line · top {cut} above
        </div>
      </td>
    </tr>
  )
}

export function OutRow({ colSpan }: { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-0">
        <div className="bg-zinc-100 border-y-2 border-zinc-400 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-zinc-600">
          Moved down · out of the process
        </div>
      </td>
    </tr>
  )
}

export function RestoreButton({ onRestore }: { onRestore: () => void }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onRestore()
      }}
      className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
    >
      Restore
    </button>
  )
}
