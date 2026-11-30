import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { SearchView } from './SearchView'
import { LeaderboardView } from './LeaderboardView'
import { MetricsView } from './MetricsView'
import { ReelsView } from './ReelsView'
import { RcApp } from './RcApp'
import { CANDIDATE_LISTS, type CandidateFilter, type ViewList } from '../lib/types'
import { DEMO_PASSWORD, isDemoUnlocked, unlockDemo } from '../lib/auth'

export function MainApp() {
  const [listKey, setListKey] = useState<ViewList | null>(null)
  const [tab, setTab] = useState<'search' | 'reels' | 'metrics' | 'leaderboard'>('search')
  const [refreshKey, setRefreshKey] = useState(0)
  const [filter, setFilter] = useState<CandidateFilter | null>(null)
  const [askingDemoPw, setAskingDemoPw] = useState<'demo' | 'rc' | null>(null)
  const [rcMode, setRcMode] = useState(false)
  const [demoPw, setDemoPw] = useState('')
  const [demoPwError, setDemoPwError] = useState(false)

  // Metrics only counts the main list (or Test), so jump to that list's Search.
  function openFiltered(f: CandidateFilter) {
    setFilter(f)
    if (listKey !== 'demo') setListKey('rush')
    setTab('search')
  }

  function enter(target: 'demo' | 'rc') {
    if (target === 'rc') setRcMode(true)
    else setListKey('demo')
  }

  function chooseTest(target: 'demo' | 'rc') {
    if (isDemoUnlocked()) enter(target)
    else setAskingDemoPw(target)
  }

  function submitDemoPw(e: FormEvent) {
    e.preventDefault()
    if (demoPw === DEMO_PASSWORD) {
      unlockDemo()
      const target = askingDemoPw ?? 'demo'
      setAskingDemoPw(null)
      setDemoPw('')
      enter(target)
    } else {
      setDemoPwError(true)
    }
  }

  if (rcMode) return <RcApp onExit={() => setRcMode(false)} />

  if (!listKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-900 px-6 safe-top safe-bottom">
        <div className="w-full max-w-sm flex flex-col gap-6">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-widest text-zinc-500 uppercase mb-1">Delta Sigma Pi</p>
            <h1 className="text-2xl font-bold text-white">DSP Rush</h1>
            <p className="text-sm text-zinc-400 mt-1">Which group do you want to view?</p>
          </div>
          <div className="flex flex-col gap-3">
            {CANDIDATE_LISTS.map((l) => (
              <button
                key={l.key}
                onClick={() => setListKey(l.key)}
                className="bg-white rounded-xl border border-zinc-200 px-5 py-4 text-left hover:bg-zinc-50 active:bg-zinc-100 transition-colors"
              >
                <p className="text-base font-semibold text-zinc-900">{l.label}</p>
              </button>
            ))}
            <button
              onClick={() => chooseTest('demo')}
              className="bg-white rounded-xl border border-zinc-200 px-5 py-4 text-left hover:bg-zinc-50 active:bg-zinc-100 transition-colors"
            >
              <p className="text-base font-semibold text-zinc-900">Test</p>
            </button>
            <button
              onClick={() => chooseTest('rc')}
              className="bg-white rounded-xl border border-zinc-200 px-5 py-4 text-left hover:bg-zinc-50 active:bg-zinc-100 transition-colors"
            >
              <p className="text-base font-semibold text-zinc-900">RC Review (Test)</p>
            </button>
            {askingDemoPw && (
              <form onSubmit={submitDemoPw} className="bg-white rounded-xl border border-zinc-200 p-4 flex flex-col gap-3">
                <label className="text-sm font-medium text-zinc-700">Password</label>
                <input
                  type="password"
                  autoFocus
                  value={demoPw}
                  onChange={(e) => {
                    setDemoPw(e.target.value)
                    setDemoPwError(false)
                  }}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-base text-zinc-900 outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
                {demoPwError && <p className="text-sm text-red-600">Incorrect password, try again.</p>}
                <button
                  type="submit"
                  className="w-full rounded-lg bg-indigo-600 py-2.5 text-white font-medium hover:bg-indigo-700 active:bg-indigo-800 transition-colors"
                >
                  Enter
                </button>
              </form>
            )}
          </div>
          <Link to="/" className="text-center text-sm text-zinc-500 hover:text-zinc-300">
            Switch role
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      {tab === 'search' && (
        <SearchView
          listKey={listKey}
          onSwitchList={() => {
            setFilter(null)
            setListKey(null)
          }}
          filter={filter}
          onClearFilter={() => setFilter(null)}
          onCommentSubmitted={() => setRefreshKey((k) => k + 1)}
        />
      )}
      {tab === 'reels' && (
        <div className="pb-[60px]">
          <ReelsView listKey={listKey} onCommentSubmitted={() => setRefreshKey((k) => k + 1)} />
        </div>
      )}
      {tab === 'metrics' && <MetricsView listKey={listKey} onSelectFilter={openFiltered} />}
      {tab === 'leaderboard' && <LeaderboardView listKey={listKey} refreshKey={refreshKey} />}
      <BottomNav
        tab={tab}
        onChange={setTab}
        onHome={() => {
          setFilter(null)
          setListKey(null)
        }}
      />
    </div>
  )
}
