import { Fragment, useMemo, useState } from 'react'
import { gradLabel } from '../../lib/classStanding'
import { deleteInterview, INTERVIEW_AREAS, summarizeInterviews } from '../../lib/interviews'
import { buildRankings, matchApplications } from '../../lib/rcTest'
import { useShowcase } from '../data'
import { ConfirmButton, EmptyState, Icon, PageHeader, stagger } from '../ui'

const fmt = (v: number | null) => (v == null ? '—' : v.toFixed(2).replace(/\.?0+$/, ''))
const frac = (v: number | null) => (v ?? 0) / 5

export function HolisticPage() {
  const { rc, interviews, candidates, loading, act } = useShowcase()
  const [expanded, setExpanded] = useState<string | null>(null)

  const match = useMemo(() => matchApplications(candidates, rc.applications), [candidates, rc.applications])
  const rows = useMemo(() => {
    const appScore = new Map(buildRankings(rc).map((r) => [r.application.id, r.average]))
    return candidates
      .map((c) => {
        const mine = interviews.filter((i) => i.candidate_key === c.id)
        const app = match.byCandidate.get(c.id)
        return { c, mine, s: summarizeInterviews(mine), app, appScore: app ? (appScore.get(app.id) ?? null) : null }
      })
      .sort((a, b) => (b.s.overall ?? -1) - (a.s.overall ?? -1) || a.c.first_name.localeCompare(b.c.first_name))
  }, [candidates, interviews, rc, match])

  const empty = !loading && interviews.length === 0

  return (
    <div>
      <PageHeader
        eyebrow="Interviews"
        title="Holistic review"
        description={`Sorted by overall interview score. Every figure is weighted by how many interviews were actually submitted (${interviews.length} so far). Open a row to read each submission.`}
      />

      {match.unmatched.length > 0 && (
        <p className="sc-card" style={{ padding: '10px 14px', marginBottom: 14, fontSize: 13, borderColor: 'var(--sc-accent)', color: 'var(--sc-muted)' }}>
          {match.unmatched.length} application{match.unmatched.length === 1 ? '' : 's'} couldn’t be matched to a candidate by email or name:{' '}
          {match.unmatched.map((a) => `${a.first_name} ${a.last_name}`.trim() || a.code).join(', ')}. You can link them from the Applications page.
        </p>
      )}

      {empty ? (
        <EmptyState title="No interview feedback yet" body="Scores appear here as soon as interviewers submit them." />
      ) : (
        <div className="sc-card" style={{ overflow: 'auto', maxHeight: 'calc(100dvh - 220px)' }}>
          <table className="sc-table">
            <thead>
              <tr>
                <th className="stick">Name</th>
                <th>Grad</th>
                <th className="r">Contribution</th>
                <th className="r">Collaboration</th>
                <th className="r">Answer quality</th>
                <th className="r">Personal</th>
                <th className="r">Professional</th>
                <th className="r" style={{ color: 'var(--sc-text)' }}>Interview</th>
                <th className="r">Application</th>
                <th className="r">Attendance</th>
                <th>Rushed</th>
                <th className="r">GPA</th>
                <th>Major</th>
                <th className="r">Interviews</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ c, mine, s, app, appScore }, i) => {
                const open = expanded === c.id
                return (
                  <Fragment key={c.id}>
                    <tr className="hover" style={stagger(i)} onClick={() => setExpanded(open ? null : c.id)}>
                      <td className="stick" style={{ fontWeight: 550 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 12, height: 12, color: 'var(--sc-faint)', transition: 'rotate 250ms var(--sc-ease)', rotate: open ? '90deg' : '0deg' }}>
                            <Icon name="chevron" size={12} />
                          </span>
                          {c.first_name} {c.last_name}
                        </span>
                      </td>
                      <td className="sc-muted">{gradLabel(c)}</td>
                      <Cell v={s.contribution} />
                      <Cell v={s.collaboration} />
                      <Cell v={s.answerQuality} />
                      <Cell v={s.personal} />
                      <Cell v={s.professional} />
                      <Cell v={s.overall} strong />
                      <Cell v={appScore} />
                      <td className="r sc-faint">TBD</td>
                      <td className="sc-muted">{app?.rushed_prior ?? '—'}</td>
                      <td className="r sc-num sc-muted">{app?.gpa ?? '—'}</td>
                      <td className="sc-muted">{c.major || app?.major || '—'}</td>
                      <td className="r sc-num sc-muted">{s.personalCount}P · {s.professionalCount}Pr</td>
                    </tr>
                    <tr>
                      <td colSpan={14} style={{ padding: 0, height: 'auto', borderBottom: open ? '1px solid var(--sc-line)' : 'none', background: 'var(--sc-raised)' }}>
                        <div className="sc-collapse" data-open={open}>
                          <div>
                            <div style={{ padding: open ? '14px 16px' : 0, display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', whiteSpace: 'normal', position: 'sticky', left: 0 }}>
                              {mine.length === 0 && <p className="sc-muted">No interview feedback yet.</p>}
                              {mine.map((iv) => (
                                <div key={iv.id} className="sc-card" style={{ padding: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                                    <p style={{ fontWeight: 550 }}>
                                      {iv.interviewer} <span className="sc-faint" style={{ fontWeight: 400, textTransform: 'capitalize' }}>· {iv.interview_type}</span>
                                    </p>
                                    <ConfirmButton label="Delete" confirmLabel="Sure?" className="sc-btn ghost danger sm" onConfirm={() => act(() => deleteInterview(iv.id), 'Submission deleted')} />
                                  </div>
                                  <p className="sc-muted sc-num" style={{ fontSize: 12, marginTop: 4 }}>
                                    {INTERVIEW_AREAS.map((a) => `${a.label} ${iv[a.key]}`).join(' · ')}
                                  </p>
                                  {iv.notes && <p style={{ marginTop: 8 }}>{iv.notes}</p>}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Cell({ v, strong }: { v: number | null; strong?: boolean }) {
  return (
    <td className="sc-bar" style={{ ['--wf' as string]: frac(v) }}>
      <span style={{ fontWeight: strong ? 650 : 400, color: v == null ? 'var(--sc-faint)' : 'var(--sc-text)' }}>{fmt(v)}</span>
    </td>
  )
}
