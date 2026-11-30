import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchCandidates } from '../lib/candidates'
import { clearInterviews } from '../lib/interviews'
import { loadRcData, resetRcTestData } from '../lib/rcTest'
import { seedApplicationsFromCandidates } from '../lib/showcaseSeed'
import { RcApp } from './RcApp'
import { SearchView } from './SearchView'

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
    if (!confirm('Clear all test applications, reviewers, scores and interviews? Your real candidates are not touched.')) return
    setBusy(true)
    try {
      await resetRcTestData()
      await clearInterviews()
      setStatus('Test data cleared.')
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black px-6 py-10 safe-top safe-bottom">
      <div className="w-full max-w-sm flex flex-col gap-6">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest text-zinc-500 uppercase mb-1">Delta Sigma Pi</p>
          <h1 className="text-2xl font-bold text-white">DSP Rush</h1>
          <p className="text-sm text-zinc-400 mt-1">Recruitment preview · pick a role</p>
        </div>

        <div className="flex flex-col gap-3">
          {ROLES.map((r) => (
            <Link
              key={r.to}
              to={r.to}
              className="bg-white rounded-xl border border-zinc-200 px-5 py-4 text-left hover:bg-zinc-50 active:bg-zinc-100 transition-colors"
            >
              <p className="text-base font-semibold text-zinc-900">{r.title}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{r.blurb}</p>
            </Link>
          ))}
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-4">
            <button disabled={busy} onClick={load} className="text-sm font-medium text-zinc-300 hover:text-white disabled:opacity-50">
              {busy ? 'Working…' : 'Load candidates'}
            </button>
            <button disabled={busy} onClick={reset} className="text-sm text-zinc-500 hover:text-zinc-300 disabled:opacity-50">
              Reset
            </button>
          </div>
          {status && <p className="text-xs text-zinc-400 text-center">{status}</p>}
        </div>

        <Link to="/" className="text-center text-sm text-zinc-500 hover:text-zinc-300">
          Exit preview
        </Link>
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
  return (
    <div className="min-h-screen bg-zinc-50">
      <SearchView
        listKey="demo"
        onSwitchList={() => navigate('/showcase')}
        filter={null}
        onClearFilter={() => {}}
        onCommentSubmitted={() => {}}
      />
    </div>
  )
}
