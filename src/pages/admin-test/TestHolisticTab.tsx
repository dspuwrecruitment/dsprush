import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { gradLabel } from '../../lib/classStanding'
import {
  clearInterviews,
  deleteInterview,
  INTERVIEW_AREAS,
  loadInterviews,
  submitInterviews,
  summarizeInterviews,
  type Interview,
  type InterviewInput,
} from '../../lib/interviews'
import { buildRankings, matchApplications, type RcData } from '../../lib/rcTest'
import type { Candidate } from '../../lib/types'

// Holistic Review: the automated version of the SVP's manual interview sheet.
// Rows are the Test candidates; APP comes from the RC review averages and
// GPA / Rushed Prior from the matched application (paired by name).

const fmt = (v: number | null) => (v == null ? '—' : v.toFixed(2).replace(/\.?0+$/, ''))

// Soft red -> yellow -> green fill for a 1-5 score.
function heat(v: number | null): string | undefined {
  if (v == null) return undefined
  const t = Math.min(1, Math.max(0, (v - 1) / 4))
  return `hsl(${Math.round(t * 120)} 60% 85%)`
}

export function TestHolisticTab({ candidates, rc }: { candidates: Candidate[]; rc: RcData }) {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    try {
      setInterviews(await loadInterviews())
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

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

  async function run(fn: () => Promise<unknown>) {
    setBusy(true)
    try {
      await fn()
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  function seedMock() {
    const interviewers = ['Jordan Ellis', 'Priya Raman', 'Marcus Webb', 'Sofia Alvarez', 'Ben Katz', 'Tasha Nguyen']
    const roll = () => 1 + Math.floor(Math.random() * 5)
    const inputs: InterviewInput[] = []
    for (const c of candidates) {
      // Mostly complete (3 + 3), some partially interviewed.
      const personal = Math.random() < 0.8 ? 3 : 1 + Math.floor(Math.random() * 2)
      const professional = Math.random() < 0.8 ? 3 : 1 + Math.floor(Math.random() * 2)
      const base = 2 + Math.random() * 3 // each candidate has a "true" level
      const near = () => Math.min(5, Math.max(1, Math.round(base + (Math.random() - 0.5) * 2) || roll()))
      ;(['personal', 'professional'] as const).forEach((type) => {
        const n = type === 'personal' ? personal : professional
        for (let k = 0; k < n; k++) {
          inputs.push({
            candidate_key: c.id,
            interviewer: interviewers[Math.floor(Math.random() * interviewers.length)],
            interview_type: type,
            contribution: near(),
            collaboration: near(),
            answer_quality: near(),
            notes: Math.random() < 0.3 ? 'Thoughtful answers, good follow-ups.' : '',
          })
        }
      })
    }
    return run(() => submitInterviews(inputs))
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
        <h2 className="text-lg font-semibold text-zinc-900">Holistic Review</h2>
        <div className="flex gap-2">
          <button disabled={busy || candidates.length === 0} onClick={seedMock} className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50">
            Load mock interviews
          </button>
          <button
            disabled={busy || interviews.length === 0}
            onClick={() => confirm('Delete all test interview feedback?') && run(clearInterviews)}
            className="px-3.5 py-2 rounded-lg border border-red-200 bg-white text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            Clear interviews
          </button>
        </div>
      </div>
      <p className="text-sm text-zinc-500 mb-4">
        Sorted by overall interview score. Each score is weighted by how many interviews were submitted ({interviews.length} so far). APP, GPA and
        Rushed Prior come from the application matched by email, then name. Click a row to see each submission.
      </p>

      {match.unmatched.length > 0 && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
          {match.unmatched.length} application{match.unmatched.length === 1 ? '' : 's'} didn&apos;t match any candidate by email or
          name: {match.unmatched.map((a) => `${a.first_name} ${a.last_name}`.trim() || a.code).join(', ')}
        </p>
      )}

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">{error}</p>}
      {loading && <p className="text-sm text-zinc-400">Loading…</p>}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="border-b border-zinc-200 text-left text-zinc-500">
              <th className="px-3 py-2.5 font-medium">Name</th>
              <th className="px-3 py-2.5 font-medium">Grad Date</th>
              <th className="px-3 py-2.5 font-medium text-right">Contribution</th>
              <th className="px-3 py-2.5 font-medium text-right">Collaboration</th>
              <th className="px-3 py-2.5 font-medium text-right">Answer Quality</th>
              <th className="px-3 py-2.5 font-medium text-right">Personal</th>
              <th className="px-3 py-2.5 font-medium text-right">Professional</th>
              <th className="px-3 py-2.5 font-medium text-right">INTERVIEW</th>
              <th className="px-3 py-2.5 font-medium text-right">APP</th>
              <th className="px-3 py-2.5 font-medium text-right">Attendance</th>
              <th className="px-3 py-2.5 font-medium">Rushed Prior?</th>
              <th className="px-3 py-2.5 font-medium text-right">GPA</th>
              <th className="px-3 py-2.5 font-medium">Major</th>
              <th className="px-3 py-2.5 font-medium text-right"># Int.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ c, mine, s, app, appScore }) => (
              <Fragment key={c.id}>
                <tr onClick={() => setExpanded(expanded === c.id ? null : c.id)} className="border-b border-zinc-50 cursor-pointer hover:bg-zinc-50">
                  <td className="px-3 py-2 font-semibold text-zinc-900">{c.first_name} {c.last_name}</td>
                  <td className="px-3 py-2 text-zinc-600">{gradLabel(c)}</td>
                  <Score v={s.contribution} />
                  <Score v={s.collaboration} />
                  <Score v={s.answerQuality} />
                  <Score v={s.personal} bold />
                  <Score v={s.professional} bold />
                  <Score v={s.overall} bold />
                  <Score v={appScore} />
                  <td className="px-3 py-2 text-right text-zinc-400">TBD</td>
                  <td className="px-3 py-2 text-zinc-600">{app?.rushed_prior ?? '—'}</td>
                  <td className="px-3 py-2 text-right text-zinc-600">{app?.gpa ?? '—'}</td>
                  <td className="px-3 py-2 text-zinc-600">{c.major || app?.major || '—'}</td>
                  <td className="px-3 py-2 text-right text-zinc-500">{s.personalCount}P · {s.professionalCount}Pr</td>
                </tr>
                {expanded === c.id && (
                  <tr className="border-b border-zinc-100 bg-zinc-50">
                    <td colSpan={14} className="px-4 py-3">
                      {mine.length === 0 ? (
                        <p className="text-sm text-zinc-400">No interview feedback yet.</p>
                      ) : (
                        <div className="grid gap-2 md:grid-cols-2 whitespace-normal">
                          {mine.map((i) => (
                            <div key={i.id} className="rounded-lg border border-zinc-200 bg-white p-3">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-zinc-900">
                                  {i.interviewer} <span className="font-normal text-zinc-400">· {i.interview_type}</span>
                                </p>
                                <button disabled={busy} onClick={() => run(() => deleteInterview(i.id))} className="text-xs text-red-500">Delete</button>
                              </div>
                              <p className="text-xs text-zinc-500 mt-1">
                                {INTERVIEW_AREAS.map((a) => `${a.label} ${i[a.key]}`).join(' · ')}
                              </p>
                              {i.notes && <p className="text-sm text-zinc-700 mt-1.5">{i.notes}</p>}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {candidates.length === 0 && <p className="text-sm text-zinc-400 px-4 py-6">No candidates.</p>}
      </div>
    </div>
  )
}

function Score({ v, bold }: { v: number | null; bold?: boolean }) {
  return (
    <td className={`px-3 py-2 text-right tabular-nums ${bold ? 'font-semibold' : ''} text-zinc-900`} style={{ backgroundColor: heat(v) }}>
      {fmt(v)}
    </td>
  )
}
