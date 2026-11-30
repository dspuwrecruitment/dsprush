import { useState, type Dispatch, type SetStateAction } from 'react'
import type { DemoComment, DemoSubmitter } from '../../lib/demoAdminData'

interface Props {
  submitters: DemoSubmitter[]
  setSubmitters: Dispatch<SetStateAction<DemoSubmitter[]>>
  setComments: Dispatch<SetStateAction<DemoComment[]>>
}

export function TestSubmittersTab({ submitters, setSubmitters, setComments }: Props) {
  const [name, setName] = useState('')

  function add() {
    const n = name.trim()
    if (!n) return
    setSubmitters((prev) => [...prev, { id: `demo-sub-${Date.now()}`, name: n, active: true }])
    setName('')
  }

  function remove(s: DemoSubmitter) {
    if (!confirm(`Delete ${s.name}? This also deletes their comments.`)) return
    setSubmitters((prev) => prev.filter((x) => x.id !== s.id))
    setComments((prev) => prev.filter((x) => x.submitterId !== s.id))
  }

  return (
    <div className="max-w-xl">
      <h2 className="text-lg font-semibold text-zinc-900 mb-4">Test Submitters ({submitters.length})</h2>
      <div className="flex gap-2 mb-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Add a name…"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
        />
        <button onClick={add} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700">
          Add
        </button>
      </div>
      <div className="rounded-lg border border-zinc-200 bg-white divide-y divide-zinc-100">
        {submitters.map((s) => (
          <div key={s.id} className="flex items-center gap-3 px-4 py-2.5">
            <span className={`flex-1 text-sm ${s.active ? 'text-zinc-800' : 'text-zinc-400 line-through'}`}>{s.name}</span>
            <button
              onClick={() => setSubmitters((prev) => prev.map((x) => (x.id === s.id ? { ...x, active: !x.active } : x)))}
              className="text-xs font-medium text-indigo-600"
            >
              {s.active ? 'Deactivate' : 'Activate'}
            </button>
            <button onClick={() => remove(s)} className="text-xs text-red-500">
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
