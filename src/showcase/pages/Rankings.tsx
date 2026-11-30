import { useMemo, useState } from 'react'
import { buildRankings, REVIEWS_PER_APPLICATION } from '../../lib/rcTest'
import { useShowcase } from '../data'
import { EmptyState, PageHeader, stagger } from '../ui'

const initials = (name: string) => name.split(' ').map((p) => p[0]).join('').slice(0, 2)

export function RankingsPage() {
  const { rc, loading } = useShowcase()
  const [completeOnly, setCompleteOnly] = useState(false)
  const all = useMemo(() => buildRankings(rc), [rc])
  const rows = completeOnly ? all.filter((r) => r.scores.length >= REVIEWS_PER_APPLICATION) : all
  const scored = all.filter((r) => r.average != null).length

  return (
    <div>
      <PageHeader
        eyebrow="Review"
        title="Rankings"
        description={`Plain average of the committee’s scores, best first. ${scored} of ${all.length} applicants have at least one score; ones still waiting on a reviewer are marked and can move.`}
        actions={
          <div className="sc-seg" role="group" aria-label="Filter">
            <button aria-pressed={!completeOnly} onClick={() => setCompleteOnly(false)}>Everyone</button>
            <button aria-pressed={completeOnly} onClick={() => setCompleteOnly(true)}>All three scored</button>
          </div>
        }
      />

      {!loading && all.length === 0 ? (
        <EmptyState title="Nothing to rank yet" body="Scores appear here as soon as reviewers submit them." />
      ) : (
        <div className="sc-card" style={{ overflow: 'auto' }}>
          <table className="sc-table">
            <thead>
              <tr>
                <th style={{ width: 48 }}>#</th>
                <th className="stick">Applicant</th>
                <th>Major</th>
                <th className="r">GPA</th>
                <th>Rushed</th>
                <th>Scores</th>
                <th className="r" style={{ width: 130 }}>Average</th>
              </tr>
            </thead>
            <tbody className="sc-stagger">
              {rows.map((r, i) => {
                const partial = r.scores.length < REVIEWS_PER_APPLICATION
                const rank = r.average != null ? all.indexOf(r) + 1 : null
                return (
                  <tr key={r.application.id} style={stagger(i)}>
                    <td className="sc-num" style={{ color: rank && rank <= 3 ? 'var(--sc-accent)' : 'var(--sc-faint)', fontWeight: rank && rank <= 3 ? 650 : 400 }}>{rank ?? '–'}</td>
                    <td className="stick">
                      <span style={{ fontWeight: 550 }}>{r.application.first_name} {r.application.last_name}</span>
                      <span className="sc-faint sc-num" style={{ fontSize: 12, marginLeft: 8 }}>{r.application.code}</span>
                    </td>
                    <td className="sc-muted">{r.application.major || '—'}</td>
                    <td className="r sc-num sc-muted">{r.application.gpa || '—'}</td>
                    <td className="sc-muted">{r.application.rushed_prior || '—'}</td>
                    <td>
                      {r.scores.length === 0 ? (
                        <span className="sc-faint">—</span>
                      ) : (
                        <span style={{ display: 'inline-flex', gap: 14 }}>
                          {r.scores.map((s, k) => (
                            <span key={k} className="sc-score" title={s.memberName}>
                              <b>{s.rating}</b>
                              <small>{initials(s.memberName)}</small>
                            </span>
                          ))}
                          {partial && <span className="sc-chip">{r.scores.length}/{REVIEWS_PER_APPLICATION}</span>}
                        </span>
                      )}
                    </td>
                    <td className="sc-bar" style={{ ['--wf' as string]: (r.average ?? 0) / 5 }}>
                      <span style={{ fontWeight: 600 }}>{r.average != null ? r.average.toFixed(2) : '—'}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && <p className="sc-muted" style={{ padding: 20 }}>No applicant has all three scores yet.</p>}
        </div>
      )}
    </div>
  )
}
