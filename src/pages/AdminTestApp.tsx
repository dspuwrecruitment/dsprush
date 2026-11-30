import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeftIcon } from '../components/icons'
import { fetchCandidates } from '../lib/candidates'
import { DEMO_SUBMITTERS, type DemoComment, type DemoSubmitter } from '../lib/demoAdminData'
import type { Candidate } from '../lib/types'
import { TestCandidatesTab } from './admin-test/TestCandidatesTab'
import { TestSubmittersTab } from './admin-test/TestSubmittersTab'
import { TestCommentsTab } from './admin-test/TestCommentsTab'
import { TestRcMembersTab } from './admin-test/TestRcMembersTab'
import { TestApplicationsTab } from './admin-test/TestApplicationsTab'
import { TestRankingsTab } from './admin-test/TestRankingsTab'
import { TestHolisticTab } from './admin-test/TestHolisticTab'
import { useRcData } from '../lib/useRcData'

type Tab = 'candidates' | 'submitters' | 'comments' | 'applications' | 'rc' | 'rankings' | 'holistic'

/**
 * Sandbox copy of the SVP View. Runs entirely on the fake Test candidates and
 * in-memory state — nothing here reads or writes Supabase. New SVP features
 * get built and tried out here first.
 */
export function AdminTestApp() {
  const [tab, setTab] = useState<Tab>('candidates')
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [submitters, setSubmitters] = useState<DemoSubmitter[]>(DEMO_SUBMITTERS)
  const [comments, setComments] = useState<DemoComment[]>([])
  const [loading, setLoading] = useState(true)
  const rc = useRcData()
  const [focusApp, setFocusApp] = useState<string | null>(null)
  const clearFocus = useCallback(() => setFocusApp(null), [])

  useEffect(() => {
    fetchCandidates('demo').then((c) => {
      setCandidates(c)
      setLoading(false)
    })
  }, [])

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="bg-white border-b border-zinc-200 px-4 sm:px-6 lg:px-8 py-4">
        <div className="max-w-[1800px] mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs text-amber-600 font-semibold">TEST · fake data, resets on refresh</p>
            <h1 className="text-xl font-bold text-zinc-900">Test SVP View</h1>
          </div>
          <Link to="/showcase" className="flex items-center gap-1 text-sm text-indigo-600 font-medium hover:text-indigo-700">
            <ChevronLeftIcon className="w-4 h-4" />
            Back to roles
          </Link>
        </div>
        <nav className="max-w-[1800px] mx-auto flex gap-1 mt-4 overflow-x-auto">
          <TabButton label="Candidates" active={tab === 'candidates'} onClick={() => setTab('candidates')} />
          <TabButton label="Submitters" active={tab === 'submitters'} onClick={() => setTab('submitters')} />
          <TabButton label="Comments" active={tab === 'comments'} onClick={() => setTab('comments')} />
          <TabButton label="Applications" active={tab === 'applications'} onClick={() => setTab('applications')} />
          <TabButton label="RC Members" active={tab === 'rc'} onClick={() => setTab('rc')} />
          <TabButton label="App Rankings" active={tab === 'rankings'} onClick={() => setTab('rankings')} />
          <TabButton label="Holistic Review" active={tab === 'holistic'} onClick={() => setTab('holistic')} />
        </nav>
      </header>

      <main className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          <p className="text-sm text-zinc-400">Loading…</p>
        ) : (
          <>
            {tab === 'candidates' && (
              <TestCandidatesTab candidates={candidates} setCandidates={setCandidates} setComments={setComments} />
            )}
            {tab === 'submitters' && (
              <TestSubmittersTab submitters={submitters} setSubmitters={setSubmitters} setComments={setComments} />
            )}
            {(tab === 'applications' || tab === 'rc' || tab === 'rankings') && rc.error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">{rc.error}</p>
            )}
            {tab === 'applications' && <TestApplicationsTab data={rc.data} reload={rc.reload} candidates={candidates} focusId={focusApp} onFocused={clearFocus} />}
            {tab === 'rc' && <TestRcMembersTab data={rc.data} reload={rc.reload} />}
            {tab === 'rankings' && <TestRankingsTab
                data={rc.data}
                candidates={candidates}
                reload={rc.reload}
                onOpenApplication={(id) => {
                  setFocusApp(id)
                  setTab('applications')
                }}
              />}
            {tab === 'holistic' && <TestHolisticTab candidates={candidates} rc={rc.data} reloadRc={rc.reload} />}
            {tab === 'comments' && (
              <TestCommentsTab comments={comments} setComments={setComments} candidates={candidates} submitters={submitters} />
            )}
          </>
        )}
      </main>
    </div>
  )
}

function TabButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-3.5 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
        active ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-zinc-500'
      }`}
    >
      {label}
    </button>
  )
}
