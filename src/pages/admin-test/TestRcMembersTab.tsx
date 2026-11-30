import { useState } from 'react'
import { addMember, removeMember, setConflict, type RcData } from '../../lib/rcTest'

interface Props {
  data: RcData
  reload: () => Promise<void>
}

export function TestRcMembersTab({ data, reload }: Props) {
  const [name, setName] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(fn: () => Promise<unknown>) {
    setBusy(true)
    try {
      await fn()
      await reload()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  const q = query.trim().toLowerCase()
  const apps = data.applications.filter(
    (a) => !q || `${a.first_name} ${a.last_name} ${a.code}`.toLowerCase().includes(q),
  )

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-semibold text-zinc-900 mb-1">RC Members ({data.members.length})</h2>
      <p className="text-sm text-zinc-500 mb-4">
        Mark conflicts of interest here. A member with a conflict is never assigned that applicant.
      </p>
      <div className="flex gap-2 mb-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && name.trim() && run(async () => { await addMember(name.trim()); setName('') })}
          placeholder="Add an RC member…"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
        />
        <button
          disabled={busy || !name.trim()}
          onClick={() => run(async () => { await addMember(name.trim()); setName('') })}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          Add
        </button>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white divide-y divide-zinc-100">
        {data.members.length === 0 && <p className="px-4 py-6 text-sm text-zinc-400">No RC members yet. Add one, or load mock data in Applications.</p>}
        {data.members.map((m) => {
          const assigned = data.assignments.filter((a) => a.member_id === m.id).length
          const done = data.reviews.filter((r) => r.member_id === m.id && r.rating != null).length
          const conflictIds = new Set(data.conflicts.filter((c) => c.member_id === m.id).map((c) => c.application_id))
          const open = openId === m.id
          return (
            <div key={m.id} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex-1 text-sm font-medium text-zinc-800">{m.name}</span>
                <span className="text-xs text-zinc-500">
                  {done}/{assigned} reviewed · {conflictIds.size} conflict{conflictIds.size === 1 ? '' : 's'}
                </span>
                <button onClick={() => setOpenId(open ? null : m.id)} className="text-xs font-medium text-indigo-600">
                  {open ? 'Close' : 'Details'}
                </button>
                <button
                  onClick={() => confirm(`Remove ${m.name}? Their assignments and reviews are deleted too.`) && run(() => removeMember(m.id))}
                  className="text-xs text-red-500"
                >
                  Remove
                </button>
              </div>
              {open && (
                <div className="mt-3 rounded-lg bg-zinc-50 border border-zinc-200 p-3">
                  <p className="text-xs font-semibold text-zinc-500 mb-1.5">Assigned applicants</p>
                  <div className="flex flex-col mb-3">
                    {data.assignments.filter((x) => x.member_id === m.id).length === 0 && (
                      <p className="text-sm text-zinc-400">None assigned yet.</p>
                    )}
                    {data.assignments
                      .filter((x) => x.member_id === m.id)
                      .map((x) => {
                        const a = data.applications.find((y) => y.id === x.application_id)
                        const r = data.reviews.find((y) => y.member_id === m.id && y.application_id === x.application_id)
                        return a ? (
                          <div key={a.id} className="flex items-center gap-2 py-0.5 text-sm text-zinc-700">
                            <span className="flex-1">
                              {a.first_name} {a.last_name} <span className="text-xs text-zinc-400">{a.code}</span>
                            </span>
                            <span className={`text-xs ${r?.rating != null ? 'font-semibold text-emerald-700' : 'text-zinc-400'}`}>
                              {r?.rating != null ? `Scored ${r.rating}` : 'To do'}
                            </span>
                          </div>
                        ) : null
                      })}
                  </div>
                  <p className="text-xs font-semibold text-zinc-500 mb-1.5">Conflicts of interest</p>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search applicants…"
                    className="w-full rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-sm mb-2"
                  />
                  <div className="max-h-56 overflow-y-auto flex flex-col">
                    {apps.map((a) => (
                      <label key={a.id} className="flex items-center gap-2.5 py-1 text-sm text-zinc-700">
                        <input
                          type="checkbox"
                          checked={conflictIds.has(a.id)}
                          disabled={busy}
                          onChange={(e) => run(() => setConflict({ member_id: m.id, application_id: a.id }, e.target.checked))}
                        />
                        {a.first_name} {a.last_name}
                        <span className="text-xs text-zinc-400">{a.code}</span>
                      </label>
                    ))}
                    {apps.length === 0 && <p className="text-sm text-zinc-400">No applicants.</p>}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
