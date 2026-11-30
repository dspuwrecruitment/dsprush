import { useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { photoSrc } from '../../lib/photo'
import { gradLabel } from '../../lib/classStanding'
import type { DemoComment } from '../../lib/demoAdminData'
import { GRAD_QUARTERS, type Candidate } from '../../lib/types'

interface Props {
  candidates: Candidate[]
  setCandidates: Dispatch<SetStateAction<Candidate[]>>
  setComments: Dispatch<SetStateAction<DemoComment[]>>
}

export function TestCandidatesTab({ candidates, setCandidates, setComments }: Props) {
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return candidates
    return candidates.filter((c) => `${c.first_name} ${c.last_name}`.toLowerCase().includes(q))
  }, [candidates, query])

  function remove(c: Candidate) {
    if (!confirm(`Delete ${c.first_name} ${c.last_name}? This also deletes their comments.`)) return
    setCandidates((prev) => prev.filter((x) => x.id !== c.id))
    setComments((prev) => prev.filter((x) => x.candidateId !== c.id))
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-zinc-900 mb-4">Test Candidates ({candidates.length})</h2>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search candidates…"
        className="w-full max-w-sm rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm mb-4 outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
      />
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-left text-zinc-500">
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Major</th>
              <th className="px-4 py-2.5 font-medium">Grad</th>
              <th className="px-4 py-2.5 font-medium">Email</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) =>
              editingId === c.id ? (
                <EditRow
                  key={c.id}
                  candidate={c}
                  onCancel={() => setEditingId(null)}
                  onSave={(patch) => {
                    setCandidates((prev) => prev.map((x) => (x.id === c.id ? { ...x, ...patch } : x)))
                    setEditingId(null)
                  }}
                />
              ) : (
                <tr key={c.id} className="border-b border-zinc-50">
                  <td className="px-4 py-2 font-medium text-zinc-800">
                    <div className="flex items-center gap-2.5">
                      {photoSrc(c.photo_url, 80) ? (
                        <img src={photoSrc(c.photo_url, 80) ?? ''} alt="" className="w-12 h-12 object-cover d-thumb" />
                      ) : (
                        <span className="w-12 h-12 inline-flex items-center justify-center border border-zinc-300 bg-zinc-100 text-sm font-mono text-zinc-500 d-thumb">
                          {c.first_name[0]}
                          {c.last_name[0]}
                        </span>
                      )}
                      {c.first_name} {c.last_name}
                    </div>
                  </td>
                  <td className="px-4 py-2 text-zinc-600">{c.major || '—'}</td>
                  <td className="px-4 py-2 text-zinc-600 whitespace-nowrap">{gradLabel(c)}</td>
                  <td className="px-4 py-2 text-zinc-500">{c.email || '—'}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <button onClick={() => setEditingId(c.id)} className="text-indigo-600 font-medium text-xs mr-3">
                      Edit
                    </button>
                    <button onClick={() => remove(c)} className="text-red-500 text-xs">
                      Delete
                    </button>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-sm text-zinc-400 px-4 py-6">No candidates found.</p>}
      </div>
    </div>
  )
}

function EditRow({
  candidate,
  onSave,
  onCancel,
}: {
  candidate: Candidate
  onSave: (patch: Partial<Candidate>) => void
  onCancel: () => void
}) {
  const [major, setMajor] = useState(candidate.major ?? '')
  const [year, setYear] = useState(candidate.grad_year?.toString() ?? '')
  const [quarter, setQuarter] = useState(candidate.grad_quarter ?? '')

  return (
    <tr className="border-b border-zinc-50 bg-indigo-50/40">
      <td className="px-4 py-2 font-medium text-zinc-800">
        {candidate.first_name} {candidate.last_name}
      </td>
      <td className="px-4 py-2">
        <input value={major} onChange={(e) => setMajor(e.target.value)} className="w-full rounded border border-zinc-200 px-2 py-1 text-sm" />
      </td>
      <td className="px-4 py-2">
        <div className="flex gap-1">
          <select value={quarter} onChange={(e) => setQuarter(e.target.value)} className="rounded border border-zinc-200 px-1 py-1 text-sm">
            <option value="">—</option>
            {GRAD_QUARTERS.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
          <input
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))}
            placeholder="Year"
            className="w-16 rounded border border-zinc-200 px-2 py-1 text-sm"
          />
        </div>
      </td>
      <td className="px-4 py-2 text-zinc-500">{candidate.email}</td>
      <td className="px-4 py-2 whitespace-nowrap">
        <button
          onClick={() =>
            onSave({
              major: major.trim() || null,
              grad_year: year ? parseInt(year, 10) : null,
              grad_quarter: (quarter || null) as Candidate['grad_quarter'],
            })
          }
          className="text-indigo-600 font-medium text-xs mr-3"
        >
          Save
        </button>
        <button onClick={onCancel} className="text-zinc-400 text-xs">
          Cancel
        </button>
      </td>
    </tr>
  )
}
