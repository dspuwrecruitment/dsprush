import { useMemo } from 'react'
import { buildRankings, REVIEWS_PER_APPLICATION, type RcData } from '../../lib/rcTest'

export function TestRankingsTab({ data }: { data: RcData }) {
  const rows = useMemo(() => buildRankings(data), [data])
  const scoredCount = rows.filter((r) => r.average != null).length

  return (
    <div>
      <h2 className="text-lg font-semibold text-zinc-900 mb-1">Rankings</h2>
      <p className="text-sm text-zinc-500 mb-4">
        Plain average of the RC scores, highest first, with who gave each score. {scoredCount}/{rows.length} applicants have at least one score.
        Rows marked partial are still waiting on reviewers and may move.
      </p>
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-left text-zinc-500">
              <th className="px-4 py-2.5 font-medium w-12">#</th>
              <th className="px-4 py-2.5 font-medium">Applicant</th>
              <th className="px-4 py-2.5 font-medium">Major</th>
              <th className="px-4 py-2.5 font-medium">GPA</th>
              <th className="px-4 py-2.5 font-medium">Rushed prior?</th>
              <th className="px-4 py-2.5 font-medium">Scores</th>
              <th className="px-4 py-2.5 font-medium">Avg</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const partial = r.scores.length < REVIEWS_PER_APPLICATION
              return (
                <tr key={r.application.id} className="border-b border-zinc-50">
                  <td className="px-4 py-2 text-zinc-400">{r.average != null ? i + 1 : '—'}</td>
                  <td className="px-4 py-2">
                    <p className="font-medium text-zinc-800">{r.application.first_name} {r.application.last_name}</p>
                    <p className="text-xs text-zinc-400 font-mono">{r.application.code}</p>
                  </td>
                  <td className="px-4 py-2 text-zinc-600">{r.application.major || '—'}</td>
                  <td className="px-4 py-2 text-zinc-600">{r.application.gpa || '—'}</td>
                  <td className="px-4 py-2 text-zinc-600">{r.application.rushed_prior || '—'}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {r.scores.length ? (
                      <span className="text-zinc-800">
                        {r.scores.map((s, k) => (
                          <span key={k}>
                            {k > 0 && <span className="text-zinc-300"> · </span>}
                            <span className="font-semibold">{s.rating}</span>
                            <span className="text-xs text-zinc-400"> {s.memberName}</span>
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span className="text-zinc-300">—</span>
                    )}
                    {r.scores.length > 0 && partial && <span className="ml-2 text-xs text-amber-600">partial {r.scores.length}/{REVIEWS_PER_APPLICATION}</span>}
                  </td>
                  <td className="px-4 py-2 font-semibold text-zinc-900">{r.average != null ? r.average.toFixed(2) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="text-sm text-zinc-400 px-4 py-6">No applications yet.</p>}
      </div>
    </div>
  )
}
