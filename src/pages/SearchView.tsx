import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Candidate, ViewList } from '../lib/types'
import { fetchCandidates, listLabel } from '../lib/candidates'
import { CandidateCard } from '../components/CandidateCard'
import { CandidateModal } from '../components/CandidateModal'

interface SearchViewProps {
  listKey: ViewList
  onSwitchList: () => void
  onCommentSubmitted: () => void
}

export function SearchView({ listKey, onSwitchList, onCommentSubmitted }: SearchViewProps) {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Candidate | null>(null)

  async function load() {
    setLoading(true)
    setCandidates(await fetchCandidates(listKey))
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return candidates
    return candidates.filter((c) =>
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(q),
    )
  }, [candidates, query])

  return (
    <div className="page-container pt-4 pb-24">
      <div className="sticky top-0 -mx-4 px-4 md:-mx-8 md:px-8 pt-[env(safe-area-inset-top)] pb-3 bg-zinc-50 border-b border-zinc-200 z-20">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold text-zinc-900">DSP Rush</h1>
            <button onClick={onSwitchList} className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
              {listLabel(listKey)} · Switch list
            </button>
          </div>
          <Link
            to="/admin"
            className="text-xs font-medium text-zinc-500 border border-zinc-300 rounded-md px-2.5 py-1 hover:bg-zinc-100"
          >
            SVP View
          </Link>
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${candidates.length || ''} candidates…`}
          className="w-full md:max-w-md rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-base text-zinc-900 outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
        />
      </div>

      {loading && <p className="text-center text-zinc-400 py-12">Loading candidates…</p>}

      {!loading && filtered.length === 0 && (
        <p className="text-center text-zinc-400 py-12">No candidates found.</p>
      )}

      <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4 mt-4">
        {filtered.map((c) => (
          <CandidateCard key={c.id} candidate={c} onClick={() => setSelected(c)} />
        ))}
      </div>

      {selected && (
        <CandidateModal
          candidate={selected}
          onClose={() => setSelected(null)}
          onSubmitted={onCommentSubmitted}
        />
      )}
    </div>
  )
}
