import { Link } from 'react-router-dom'
import { REVIEWS_PER_APPLICATION } from '../../lib/rcTest'
import { useShowcase } from '../data'
import { ConfirmButton, EmptyState, PageHeader, Ring, stagger } from '../ui'

export function OverviewPage() {
  const { rc, interviews, candidates, loading, error, busy, loadSamples, resetAll } = useShowcase()

  const apps = rc.applications.length
  const reviewers = rc.assignments.length
  const scored = rc.reviews.filter((r) => r.rating != null).length
  const fullyAssigned = rc.applications.filter(
    (a) => rc.assignments.filter((x) => x.application_id === a.id).length >= REVIEWS_PER_APPLICATION,
  ).length
  const interviewed = candidates.filter((c) => interviews.some((i) => i.candidate_key === c.id)).length

  const steps = [
    {
      to: '/showcase/applications',
      title: 'Applications',
      body: 'Upload the form export, then give every applicant three reviewers. Conflicts are respected.',
      value: fullyAssigned,
      max: apps,
      stat: apps ? `${fullyAssigned} of ${apps} fully assigned` : 'Nothing imported yet',
    },
    {
      to: '/showcase/members',
      title: 'Committee',
      body: 'Add reviewers and flag anyone who knows an applicant.',
      value: rc.members.length ? 1 : 0,
      max: 1,
      stat: `${rc.members.length} reviewer${rc.members.length === 1 ? '' : 's'} · ${rc.conflicts.length} conflict${rc.conflicts.length === 1 ? '' : 's'}`,
    },
    {
      to: '/showcase/review',
      title: 'Anonymous review',
      body: 'Reviewers read each application by code and score it 1–5. Rankings update as scores arrive.',
      value: scored,
      max: reviewers,
      stat: reviewers ? `${scored} of ${reviewers} reviews in` : 'Waiting on assignments',
    },
    {
      to: '/showcase/interviews',
      title: 'Interviews',
      body: 'Interviewers score contribution, collaboration and answer quality straight from a profile.',
      value: interviewed,
      max: candidates.length,
      stat: `${interviewed} of ${candidates.length} candidates interviewed`,
    },
    {
      to: '/showcase/holistic',
      title: 'Holistic review',
      body: 'Application and interview scores side by side, with every submission one click away.',
      value: interviewed && scored ? 1 : 0,
      max: 1,
      stat: interviewed && scored ? 'Ready to review' : 'Fills in as scores arrive',
    },
  ]
  const next = steps.findIndex((s) => s.max === 0 || s.value < s.max)

  return (
    <div>
      <PageHeader
        eyebrow="Recruitment workflow"
        title="From application to shortlist"
        description="Everything the committee does between the application form and the holistic review, in one place. This preview runs on sample data."
        actions={
          apps === 0 && !loading && !error ? (
            <button className="sc-btn primary" disabled={busy} onClick={loadSamples}>
              {busy ? 'Loading…' : 'Load sample data'}
            </button>
          ) : null
        }
      />

      {error && <EmptyState title="Couldn’t reach the data" body={error} />}

      {!error && (
        <ol className="sc-stagger" style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
          {steps.map((s, i) => {
            const done = s.max > 0 && s.value >= s.max
            return (
              <li key={s.title} style={stagger(i)}>
                <Link to={s.to} className="sc-card sc-row hover" style={{ gridTemplateColumns: 'auto minmax(0,1fr) auto', padding: '16px 18px', display: 'grid' }}>
                  <Ring value={s.value} max={s.max} size={34} done={done} />
                  <div style={{ minWidth: 0 }}>
                    <p className="sc-h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {s.title}
                      {i === next && !loading && apps > 0 && <span className="sc-chip accent">Next</span>}
                    </p>
                    <p className="sc-muted" style={{ marginTop: 2 }}>{s.body}</p>
                  </div>
                  <span className="sc-muted sc-num" style={{ fontSize: 13, textAlign: 'right' }}>{s.stat}</span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}

      {apps > 0 && (
        <div style={{ marginTop: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <p className="sc-faint" style={{ fontSize: 13 }}>Sample data lives in a separate test area. Resetting never touches real records.</p>
          <ConfirmButton label="Reset sample data" confirmLabel="Click again to reset" onConfirm={resetAll} className="sc-btn ghost sm" />
        </div>
      )}
    </div>
  )
}
