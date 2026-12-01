import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchCandidates } from '../lib/candidates'
import { clearInterviews } from '../lib/interviews'
import { loadRcData, resetRcTestData } from '../lib/rcTest'
import { clearMovesAndCuts } from '../lib/rankMoves'
import { seedApplicationsFromCandidates } from '../lib/showcaseSeed'
import { ThemeToggle } from '../showcase/Theme'
import { RcApp } from './RcApp'
import { ShowcaseCandidates } from '../showcase/ShowcaseCandidates'

const ROLES = [
  { to: '/admin-test', title: 'SVP', blurb: 'Applications, assignments, rankings and holistic review' },
  { to: '/rc-test', title: 'Recruitment Committee', blurb: 'Review assigned applications and score them' },
  { to: '/interview-test', title: 'Candidates', blurb: 'Browse candidates and submit interview feedback' },
]

export function ShowcasePicker() {
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  async function load() {
    setBusy(true)
    try {
      const [data, candidates] = await Promise.all([loadRcData(), fetchCandidates('demo')])
      const added = await seedApplicationsFromCandidates(data, candidates)
      setStatus(added ? `Added ${added} candidates as applications.` : 'Every candidate is already loaded.')
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  async function reset() {
    if (!confirm('Clear all test applications, reviewers, scores, interviews, moves and cut lines? Your real candidates are not touched.')) return
    setBusy(true)
    try {
      await resetRcTestData()
      await clearInterviews()
      await clearMovesAndCuts()
      setStatus('Test data cleared.')
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div className="d-top" style={{ justifyContent: 'space-between' }}>
        <span className="d-brand">DSP Rush</span>
        <div className="d-top-right">
          <ThemeToggle />
        </div>
      </div>
      <div style={{ flex: 1, width: '100%', maxWidth: 520, margin: '0 auto', padding: '56px 24px 40px' }}>
        <div className="d-lbl">Delta Sigma Pi</div>
        <h1 style={{ fontSize: 30, fontWeight: 600, marginTop: 8 }}>Recruitment preview</h1>
        <p className="d-muted" style={{ marginTop: 8, lineHeight: 1.5 }}>
          Choose a role to see its screens. Everything here runs on a separate test area.
        </p>

        <div style={{ marginTop: 28, borderTop: '2px solid var(--fg)' }}>
          {ROLES.map((r) => (
            <Link key={r.to} to={r.to} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '18px 2px', borderBottom: '1px solid var(--rule)' }}>
              <span>
                <span style={{ display: 'block', fontSize: 16, fontWeight: 600 }}>{r.title}</span>
                <span className="d-muted" style={{ display: 'block', marginTop: 3, fontSize: 12 }}>
                  {r.blurb}
                </span>
              </span>
              <span className="d-faint" style={{ fontSize: 18 }}>
                &rsaquo;
              </span>
            </Link>
          ))}
        </div>

        <div style={{ marginTop: 28 }}>
          <div className="d-lbl" style={{ marginBottom: 8 }}>
            Test data
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="d-btn" disabled={busy} onClick={load}>
              {busy ? 'Working…' : 'Load candidates'}
            </button>
            <button className="d-btn" disabled={busy} onClick={reset}>
              Reset
            </button>
          </div>
          {status && <p className="d-muted" style={{ marginTop: 10, fontSize: 12 }}>{status}</p>}
        </div>

        <div style={{ marginTop: 36 }}>
          <Link to="/" className="d-link">
            Exit preview
          </Link>
        </div>
      </div>
    </div>
  )
}

export function ShowcaseRcRoute() {
  const navigate = useNavigate()
  return <RcApp onExit={() => navigate('/showcase')} />
}

export function ShowcaseInterviewRoute() {
  const navigate = useNavigate()
  return <ShowcaseCandidates onBack={() => navigate('/showcase')} />
}
