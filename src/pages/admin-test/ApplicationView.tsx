import { useEffect } from 'react'
import { matchApplications, type RcApplication, type RcData } from '../../lib/rcTest'
import type { Candidate } from '../../lib/types'

/**
 * Full-page view of one application, laid out like the committee reviewer's
 * reading screen, plus a rail only the SVP sees: the applicant's name, who
 * reviewed it and what they scored.
 */
export function ApplicationView({
  app,
  data,
  candidates,
  backLabel,
  onBack,
}: {
  app: RcApplication
  data: RcData
  candidates: Candidate[]
  backLabel: string
  onBack: () => void
}) {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [app.id])

  const name = `${app.first_name} ${app.last_name}`.trim()
  const matched = candidates.find((c) => matchApplications(candidates, data.applications).byCandidate.get(c.id)?.id === app.id)
  const reviewers = data.assignments
    .filter((a) => a.application_id === app.id)
    .map((a) => ({
      name: data.members.find((m) => m.id === a.member_id)?.name ?? 'Unknown',
      rating: data.reviews.find((r) => r.member_id === a.member_id && r.application_id === a.application_id)?.rating ?? null,
    }))
  const scores = reviewers.map((r) => r.rating).filter((n): n is number => n != null)
  const average = scores.length ? scores.reduce((s, n) => s + n, 0) / scores.length : null

  const facts = [app.year_in_school, app.grad_date, app.major, app.gpa && `GPA ${app.gpa}`, app.rushed_prior && `Rushed before: ${app.rushed_prior}`].filter(Boolean) as string[]
  const questions: [string, string | null][] = [
    ['What are your involvements on and off campus?', app.involvements],
    ['How might your contributions to DSP be informed by the communities that have served you?', app.q_communities],
    ['Describe a personal or professional goal. Why are you pursuing it, and what progress have you made?', app.q_goal],
    ['Why do you want to join DSP?', app.q_why],
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingBottom: 14 }}>
        <button className="d-btn sm" onClick={onBack}>
          ‹ Back to {backLabel}
        </button>
        <span className="d-lbl">Application</span>
      </div>
      <div className="d-appview" style={{ borderTop: '2px solid var(--fg)' }}>
        <div style={{ padding: '24px 40px 40px 0' }}>
          <div style={{ maxWidth: 700 }}>
            <div className="d-lbl">Applicant</div>
            <h1 style={{ fontSize: 30, fontWeight: 600, marginTop: 4 }}>
              {name || app.code}
              <span className="d-mono d-faint" style={{ fontSize: 15, fontWeight: 400, marginLeft: 14 }}>{app.code}</span>
            </h1>
            <div className="d-muted" style={{ marginTop: 12, padding: '10px 0', borderTop: '1px solid var(--rule)', borderBottom: '1px solid var(--rule)', display: 'flex', flexWrap: 'wrap', gap: '4px 22px', fontSize: 12 }}>
              {facts.map((f) => (
                <span key={f}>{f}</span>
              ))}
            </div>
            {questions.map(([q, a]) => (
              <section key={q} style={{ marginTop: 20 }}>
                <h3 style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)', lineHeight: 1.4 }}>{q}</h3>
                <p style={{ margin: '5px 0 0', fontSize: 14, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{a || '—'}</p>
              </section>
            ))}
          </div>
        </div>

        <aside style={{ borderLeft: '1px solid var(--rule)', padding: '24px 0 40px 28px' }}>
          <div className="d-lbl">SVP only</div>
          <dl style={{ margin: '10px 0 0', display: 'grid', gap: 14 }}>
            <div>
              <dt className="d-lbl">Name</dt>
              <dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{name || '—'}</dd>
            </div>
            <div>
              <dt className="d-lbl">Email</dt>
              <dd className="d-mono" style={{ margin: '2px 0 0', fontSize: 12 }}>{app.email || '—'}</dd>
            </div>
            <div>
              <dt className="d-lbl">Candidate profile</dt>
              <dd style={{ margin: '2px 0 0' }}>{matched ? `${matched.first_name} ${matched.last_name}` : 'Not linked'}</dd>
            </div>
          </dl>

          <div className="d-lbl" style={{ marginTop: 28, paddingBottom: 6, borderBottom: '1px solid var(--fg)', display: 'flex', justifyContent: 'space-between' }}>
            <span>Reviewers</span>
            <span>{average != null ? `Average ${average.toFixed(2)}` : 'No scores yet'}</span>
          </div>
          {reviewers.length === 0 && <p className="d-faint" style={{ padding: '10px 0' }}>No reviewers assigned yet.</p>}
          {reviewers.map((r) => (
            <div key={r.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--rule2)' }}>
              <span>{r.name}</span>
              <span className="d-mono" style={{ fontWeight: r.rating != null ? 600 : 400, color: r.rating != null ? 'var(--fg)' : 'var(--faint)' }}>{r.rating ?? 'Not scored'}</span>
            </div>
          ))}
        </aside>
      </div>
    </div>
  )
}
