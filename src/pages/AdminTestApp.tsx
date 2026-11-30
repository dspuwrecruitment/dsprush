import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ThemeProvider, ThemeToggle } from '../showcase/Theme'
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
import { ApplicationView } from './admin-test/ApplicationView'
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
  // An open application, plus the tab and scroll position to return to.
  const [viewing, setViewing] = useState<{ id: string; back: Tab; scroll: number } | null>(null)

  function openApplication(id: string, back: Tab) {
    setViewing({ id, back, scroll: window.scrollY })
  }
  function closeApplication() {
    if (!viewing) return
    const { back, scroll } = viewing
    setTab(back)
    setViewing(null)
    setTimeout(() => window.scrollTo(0, scroll), 60)
  }
  const viewedApp = viewing ? rc.data.applications.find((a) => a.id === viewing.id) : undefined

  useEffect(() => {
    fetchCandidates('demo').then((c) => {
      setCandidates(c)
      setLoading(false)
    })
  }, [])

  const tabs: [Tab, string][] = [
    ['candidates', 'Candidates'],
    ['submitters', 'Submitters'],
    ['comments', 'Comments'],
    ['applications', 'Applications'],
    ['rc', 'Committee'],
    ['rankings', 'App Rankings'],
    ['holistic', 'Holistic Review'],
  ]

  return (
    <ThemeProvider>
      <header className="d-top">
        <div className="d-brand">
          DSP Rush
          <span className="d-lbl" style={{ border: '1px solid var(--rule)', padding: '3px 7px' }}>
            SVP
          </span>
        </div>
        <nav className="d-tabs" aria-label="Sections">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              className={`d-tab${tab === key && !viewing ? ' active' : ''}`}
              onClick={() => {
                setViewing(null)
                setTab(key)
              }}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="d-top-right">
          <span className="d-lbl" title="Everything here is sample or test data">Test data</span>
          <Link to="/showcase" className="d-link">
            Back to roles
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="d-page">
        {loading ? (
          <p className="d-faint">Loading…</p>
        ) : viewing && viewedApp ? (
          <ApplicationView
            app={viewedApp}
            data={rc.data}
            candidates={candidates}
            backLabel={tabs.find(([k]) => k === viewing.back)?.[1] ?? 'list'}
            onBack={closeApplication}
          />
        ) : (
          <>
            {tab === 'candidates' && (
              <TestCandidatesTab candidates={candidates} setCandidates={setCandidates} setComments={setComments} />
            )}
            {tab === 'submitters' && (
              <TestSubmittersTab submitters={submitters} setSubmitters={setSubmitters} setComments={setComments} />
            )}
            {(tab === 'applications' || tab === 'rc' || tab === 'rankings') && rc.error && (
              <p style={{ color: 'var(--danger)', border: '1px solid var(--danger)', padding: '8px 12px', marginBottom: 16 }}>{rc.error}</p>
            )}
            {tab === 'applications' && <TestApplicationsTab data={rc.data} reload={rc.reload} candidates={candidates} onOpen={(id) => openApplication(id, 'applications')} />}
            {tab === 'rc' && <TestRcMembersTab data={rc.data} reload={rc.reload} />}
            {tab === 'rankings' && (
              <TestRankingsTab
                data={rc.data}
                candidates={candidates}
                reload={rc.reload}
                onOpenApplication={(id) => openApplication(id, 'rankings')}
              />
            )}
            {tab === 'holistic' && <TestHolisticTab candidates={candidates} rc={rc.data} reloadRc={rc.reload} />}
            {tab === 'comments' && (
              <TestCommentsTab comments={comments} setComments={setComments} candidates={candidates} submitters={submitters} />
            )}
          </>
        )}
      </main>
    </ThemeProvider>
  )
}
