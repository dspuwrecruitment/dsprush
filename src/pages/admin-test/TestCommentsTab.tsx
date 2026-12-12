import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { supabase } from '../../lib/supabase'
import { SHOWCASE_COMMENT_TAG } from '../../lib/featureFlags'
import type { DemoComment, DemoSubmitter } from '../../lib/demoAdminData'
import { SENTIMENT_COLORS, SENTIMENTS, type Candidate, type CommentWithRelations } from '../../lib/types'

interface Props {
  comments: DemoComment[]
  setComments: Dispatch<SetStateAction<DemoComment[]>>
  candidates: Candidate[]
  submitters: DemoSubmitter[]
}

export function TestCommentsTab({ comments, setComments, candidates, submitters }: Props) {
  const [query, setQuery] = useState('')
  // Comments submitted from the showcase candidates tab live in the real comments table.
  const [real, setReal] = useState<CommentWithRelations[]>([])

  useEffect(() => {
    supabase
      .from('comments')
      .select('*, candidates(id, first_name, last_name), submitters(id, name)')
      .order('created_at', { ascending: false })
      .then(({ data }) => setReal(((data as CommentWithRelations[]) ?? []).filter((r) => r.comment_text.startsWith(SHOWCASE_COMMENT_TAG))))
  }, [])

  async function remove(id: string) {
    if (real.some((r) => r.id === id)) {
      const { error } = await supabase.from('comments').delete().eq('id', id)
      if (!error) setReal((prev) => prev.filter((r) => r.id !== id))
    } else setComments((prev) => prev.filter((x) => x.id !== id))
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const fromDb: DemoComment[] = real.map((r) => ({
      id: r.id,
      candidateId: r.candidate_id,
      submitterId: r.submitter_id,
      sentiment: r.sentiment,
      text: r.comment_text.slice(SHOWCASE_COMMENT_TAG.length),
      createdAt: r.created_at,
    }))
    const realById = new Map(real.map((r) => [r.id, r]))
    return [...fromDb, ...comments]
      .map((c) => {
        const r = realById.get(c.id)
        const cand = candidates.find((x) => x.id === c.candidateId)
        const sub = submitters.find((x) => x.id === c.submitterId)
        return {
          c,
          candidate: r?.candidates ? `${r.candidates.first_name} ${r.candidates.last_name}` : cand ? `${cand.first_name} ${cand.last_name}` : 'Unknown',
          submitter: r?.submitters?.name ?? sub?.name ?? 'Unknown',
        }
      })
      .filter((r) => !q || `${r.candidate} ${r.submitter} ${r.c.text}`.toLowerCase().includes(q))
      .sort((a, b) => b.c.createdAt.localeCompare(a.c.createdAt))
  }, [comments, real, candidates, submitters, query])

  return (
    <div>
      <h2 className="text-lg font-semibold text-zinc-900 mb-4">Test Comments ({rows.length})</h2>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by candidate, submitter or text…"
        className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm mb-4 outline-none focus:ring-2 focus:ring-indigo-500"
      />
      <div className="grid gap-3 lg:grid-cols-2">
        {rows.map(({ c, candidate, submitter }) => {
          const sentiment = SENTIMENTS.find((s) => s.value === c.sentiment)!
          return (
            <div key={c.id} className="rounded-lg border border-zinc-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <p className="text-sm font-semibold text-zinc-900">{candidate}</p>
                <span className={`text-xs font-medium ${SENTIMENT_COLORS[c.sentiment].text}`}>{sentiment.label}</span>
              </div>
              <p className="text-sm text-zinc-700">{c.text}</p>
              <div className="flex items-center justify-between mt-2.5">
                <p className="text-xs text-zinc-400">
                  {submitter} · {new Date(c.createdAt).toLocaleDateString()}
                </p>
                <button onClick={() => remove(c.id)} className="text-xs text-red-500">
                  Delete
                </button>
              </div>
            </div>
          )
        })}
      </div>
      {rows.length === 0 && <p className="text-sm text-zinc-400">No comments found.</p>}
    </div>
  )
}
