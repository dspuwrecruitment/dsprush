import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEMO_CANDIDATES } from '../lib/demoData'
import { clearInterviews, loadInterviews, type Interview } from '../lib/interviews'
import { resetRcTestData, type RcData } from '../lib/rcTest'
import { seedSampleData } from '../lib/showcaseSeed'
import { useRcData } from '../lib/useRcData'
import type { Candidate } from '../lib/types'
import { useToast } from './ui'

interface ShowcaseCtx {
  rc: RcData
  interviews: Interview[]
  candidates: Candidate[]
  loading: boolean
  error: string
  busy: boolean
  /** Run a write, refresh everything, and report the outcome. */
  act: (fn: () => Promise<unknown>, done?: string) => Promise<boolean>
  loadSamples: () => Promise<boolean>
  resetAll: () => Promise<boolean>
}

const Ctx = createContext<ShowcaseCtx | null>(null)

export function useShowcase() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useShowcase outside provider')
  return v
}

export function ShowcaseDataProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const rcState = useRcData()
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [interviewError, setInterviewError] = useState('')
  const [interviewsLoading, setInterviewsLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const candidates = DEMO_CANDIDATES

  const reloadInterviews = useCallback(async () => {
    try {
      setInterviews(await loadInterviews())
      setInterviewError('')
    } catch (e) {
      setInterviewError(e instanceof Error ? e.message : 'Something went wrong')
    }
    setInterviewsLoading(false)
  }, [])

  useEffect(() => {
    reloadInterviews()
  }, [reloadInterviews])

  const act = useCallback(
    async (fn: () => Promise<unknown>, done?: string) => {
      setBusy(true)
      try {
        await fn()
        await Promise.all([rcState.reload(), reloadInterviews()])
        if (done) toast(done)
        setBusy(false)
        return true
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Something went wrong', 'error')
        setBusy(false)
        return false
      }
    },
    [rcState, reloadInterviews, toast],
  )

  const loadSamples = useCallback(
    () => act(() => seedSampleData(rcState.data, candidates), 'Sample data loaded'),
    [act, rcState.data, candidates],
  )
  const resetAll = useCallback(
    () =>
      act(async () => {
        await resetRcTestData()
        await clearInterviews()
      }, 'Sample data cleared'),
    [act],
  )

  const value = useMemo<ShowcaseCtx>(
    () => ({
      rc: rcState.data,
      interviews,
      candidates,
      loading: rcState.loading || interviewsLoading,
      error: rcState.error || interviewError,
      busy,
      act,
      loadSamples,
      resetAll,
    }),
    [rcState.data, rcState.loading, rcState.error, interviews, candidates, interviewsLoading, interviewError, busy, act, loadSamples, resetAll],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
