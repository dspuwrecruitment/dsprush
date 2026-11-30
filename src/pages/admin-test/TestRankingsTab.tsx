import { Fragment, useMemo, useState } from 'react'
import { fmt, heat } from '../../lib/scoreFormat'
import { mockAllScores } from '../../lib/mockScores'
import { buildRankings, REVIEWS_PER_APPLICATION, type RcData } from '../../lib/rcTest'
import type { Candidate } from '../../lib/types'

// App Rankings: same table layout as Holistic Review, but for the RC's
// application scores. Plain average of the scores each applicant received.

export function TestRankingsTab({
  data,
  candidates,
  reload,
  onOpenApplication,
}: {
  data: RcData
  candidates: Candidate[]
  reload: () => Promise<void>
  onOpenApplication: (applicationId: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function mock() {
    if (!confirm('Fill in random scores for everyone? Existing scores are kept; only gaps are filled.')) return
    setBusy(true)
    try {
      setMessage(await mockAllScores(data, candidates))
      await reload()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  const rows = useMemo(() => buildRankings(data), [data])
  const [expanded, setExpanded] = useState<string | null>(null)
  const scoredCount = rows.filter((r) => r.average != null).length

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
        <h2 className="text-lg font-semibold text-zinc-900">App Rankings</h2>
        <button disabled={busy} onClick={mock} className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50">
          {busy ? 'Working…' : 'Mock Data'}
        </button>
      </div>
      {message && <p className="text-sm text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 mb-3">{message}</p>}
      <p className="text-sm text-zinc-500 mb-4">
        Plain average of the RC scores, highest first. {scoredCount}/{rows.length} applicants have at least one score. Rows with fewer than{' '}
        {REVIEWS_PER_APPLICATION} scores are still waiting on reviewers. Click a row to see who gave which score.
      </p>
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="border-b border-zinc-200 text-center text-zinc-500">
              <th className="px-3 py-2.5 font-medium w-10">#</th>
              <th className="px-3 py-2.5 font-medium">Name</th>
              <th className="px-3 py-2.5 font-medium">Grad Date</th>
              <th className="px-3 py-2.5 font-medium text-center">Score 1</th>
              <th className="px-3 py-2.5 font-medium text-center">Score 2</th>
              <th className="px-3 py-2.5 font-medium text-center">Score 3</th>
              <th className="px-3 py-2.5 font-medium text-center">APP</th>
              <th className="px-3 py-2.5 font-medium">Rushed Prior?</th>
              <th className="px-3 py-2.5 font-medium text-center">GPA</th>
              <th className="px-3 py-2.5 font-medium">Major</th>
              <th className="px-3 py-2.5 font-medium text-center"># Reviews</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const a = r.application
              const grad = [a.grad_date, a.year_in_school && `(${a.year_in_school})`].filter(Boolean).join(' ')
              return (
                <Fragment key={a.id}>
                  <tr onClick={() => setExpanded(expanded === a.id ? null : a.id)} className="border-b border-zinc-50 cursor-pointer hover:bg-zinc-50">
                    <td className="px-3 py-2 text-zinc-400">{r.average != null ? i + 1 : '—'}</td>
                    <td className="px-3 py-2 font-semibold text-zinc-900">
                      {a.first_name} {a.last_name}
                      <span className="ml-2 text-xs font-normal text-zinc-400">{a.code}</span>
                    </td>
                    <td className="px-3 py-2 text-zinc-600">{grad || '—'}</td>
                    {Array.from({ length: REVIEWS_PER_APPLICATION }, (_, k) => (
                      <Score key={k} v={r.scores[k]?.rating ?? null} />
                    ))}
                    <Score v={r.average} bold />
                    <td className="px-3 py-2 text-zinc-600">{a.rushed_prior ?? '—'}</td>
                    <td className="px-3 py-2 text-center text-zinc-600">{a.gpa ?? '—'}</td>
                    <td className="px-3 py-2 text-zinc-600">{a.major || '—'}</td>
                    <td className="px-3 py-2 text-center text-zinc-500">
                      {r.scores.length}/{REVIEWS_PER_APPLICATION}
                    </td>
                    <td className="px-3 py-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenApplication(a.id)
                        }}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        View application ›
                      </button>
                    </td>
                  </tr>
                  {expanded === a.id && (
                    <tr className="border-b border-zinc-100 bg-zinc-50">
                      <td colSpan={12} className="px-4 py-3 text-left">
                        {r.scores.length === 0 ? (
                          <p className="text-sm text-zinc-400">No scores yet.</p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {r.scores.map((s, k) => (
                              <span key={k} className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700">
                                {s.memberName} <span className="font-semibold text-zinc-900">{s.rating}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="text-sm text-zinc-400 px-4 py-6">No applications yet.</p>}
      </div>
    </div>
  )
}

function Score({ v, bold }: { v: number | null; bold?: boolean }) {
  return (
    <td className={`px-3 py-2 text-center tabular-nums ${bold ? 'font-semibold' : ''} text-zinc-900`} style={{ backgroundColor: heat(v) }}>
      {fmt(v)}
    </td>
  )
}
