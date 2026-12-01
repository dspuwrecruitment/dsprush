import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { gradLabel } from '../../lib/classStanding'
import {
  clearInterviews,
  deleteInterview,
  INTERVIEW_AREAS,
  loadInterviews,
  summarizeInterviews,
  type Interview,
} from '../../lib/interviews'
import { CutLineInput, CutLineRow, MoveButtons, MoveNoteDialog, OutRow, RestoreButton } from '../../components/MoveNoteDialog'
import { applyMoves } from '../../lib/rankMoves'
import { useRankBoard } from '../../lib/useRankBoard'
import { fmt, heat } from '../../lib/scoreFormat'
import { mockAllScores } from '../../lib/mockScores'
import { buildRankings, matchApplications, type RcData } from '../../lib/rcTest'
import type { Candidate } from '../../lib/types'

// Holistic Review: the automated version of the SVP's manual interview sheet.
// Rows are the Test candidates; APP comes from the RC review averages and
// GPA / Rushed Prior from the matched application (paired by name).

export function TestHolisticTab({ candidates, rc, reloadRc }: { candidates: Candidate[]; rc: RcData; reloadRc: () => Promise<void> }) {
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<{ id: string; name: string; direction: 'up' | 'down' } | null>(null)
  const board = useRankBoard('holistic')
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

  const scored = useMemo(() => {
    const appScore = new Map(buildRankings(rc).map((r) => [r.application.id, r.average]))
    return candidates
      .map((c) => {
        const mine = interviews.filter((i) => i.candidate_key === c.id)
        const app = match.byCandidate.get(c.id)
        return { c, mine, s: summarizeInterviews(mine), app, appScore: app ? (appScore.get(app.id) ?? null) : null }
      })
      .sort((a, b) => (b.s.overall ?? -1) - (a.s.overall ?? -1) || a.c.first_name.localeCompare(b.c.first_name))
  }, [candidates, interviews, rc, match])

  // Score order first, then the SVP's manual moves on top.
  const { rows, droppedRows, lineAt } = useMemo(() => {
    const byId = new Map(scored.map((r) => [r.c.id, r]))
    const { order, dropped, cut: lineAt } = applyMoves(scored.map((r) => r.c.id), board.moves, board.cut)
    const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((r): r is NonNullable<typeof r> => !!r)
    return { rows: pick(order), droppedRows: pick(dropped), lineAt }
  }, [scored, board.moves, board.cut])
  const all = [...rows, ...droppedRows]
  const movedIds = new Set(board.moves.map((m) => m.subject_key))
  const nameOf = (board_: 'app' | 'holistic', key: string) => {
    if (board_ === 'holistic') {
      const c = candidates.find((x) => x.id === key)
      return c ? `${c.first_name} ${c.last_name}` : 'Unknown'
    }
    const a = rc.applications.find((x) => x.id === key)
    return a ? `${a.first_name} ${a.last_name}`.trim() || a.code : 'Unknown'
  }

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

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
        <h2 className="text-lg font-semibold text-zinc-900">Holistic Review</h2>
        <div className="flex items-center gap-4 flex-wrap">
          <CutLineInput value={lineAt} onChange={(n) => board.setCut(n - (lineAt - board.cut))} />
          <button
            disabled={busy}
            onClick={() =>
              confirm('Fill in random scores for everyone? Existing scores and interviews are kept; only gaps are filled.') &&
              run(async () => {
                setMessage(await mockAllScores(rc, candidates))
                await reloadRc()
              })
            }
            className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            {busy ? 'Working…' : 'Mock Data'}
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

      {message && <p className="text-sm text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 mb-4">{message}</p>}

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
            <tr className="border-b border-zinc-200 text-center text-zinc-500">
              <th className="px-3 py-2.5 font-medium text-left">Name</th>
              <th className="px-3 py-2.5 font-medium text-left">Grad Date</th>
              <th className="px-3 py-2.5 font-medium text-center">Contribution</th>
              <th className="px-3 py-2.5 font-medium text-center">Collaboration</th>
              <th className="px-3 py-2.5 font-medium text-center">Answer Quality</th>
              <th className="px-3 py-2.5 font-medium text-center">Personal</th>
              <th className="px-3 py-2.5 font-medium text-center">Professional</th>
              <th className="px-3 py-2.5 font-medium text-center">INTERVIEW</th>
              <th className="px-3 py-2.5 font-medium text-center">APP</th>
              <th className="px-3 py-2.5 font-medium text-center">Attendance</th>
              <th className="px-3 py-2.5 font-medium text-left">Rushed Prior?</th>
              <th className="px-3 py-2.5 font-medium text-center">GPA</th>
              <th className="px-3 py-2.5 font-medium text-left">Major</th>
              <th className="px-3 py-2.5 font-medium text-center"># Int.</th>
              <th className="px-3 py-2.5 font-medium text-center">Move</th>
            </tr>
          </thead>
          <tbody>
            {all.map(({ c, mine, s, app, appScore }, i) => {
              const isOut = i >= rows.length
              return (
              <Fragment key={c.id}>
                {i === rows.length && droppedRows.length > 0 && <OutRow colSpan={15} />}
                <tr onClick={() => setExpanded(expanded === c.id ? null : c.id)} className={`border-b border-zinc-50 cursor-pointer hover:bg-zinc-50 ${isOut ? 'bg-zinc-50 opacity-60' : i >= lineAt ? 'opacity-70' : ''}`}>
                  <td className="px-3 py-2 font-semibold text-zinc-900">
                    <span className="mr-2 text-xs font-normal text-zinc-400">{isOut ? '—' : i + 1}</span>
                    {c.first_name} {c.last_name}
                    {isOut ? (
                      <span className="ml-2 rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-600">Moved down</span>
                    ) : (
                      movedIds.has(c.id) && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-700">Moved</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-zinc-600">{gradLabel(c)}</td>
                  <Score v={s.contribution} />
                  <Score v={s.collaboration} />
                  <Score v={s.answerQuality} />
                  <Score v={s.personal} bold />
                  <Score v={s.professional} bold />
                  <Score v={s.overall} bold />
                  <Score v={appScore} />
                  <td className="px-3 py-2 text-center text-zinc-400">TBD</td>
                  <td className="px-3 py-2 text-zinc-600">{app?.rushed_prior ?? '—'}</td>
                  <td className="px-3 py-2 text-center text-zinc-600">{app?.gpa ?? '—'}</td>
                  <td className="px-3 py-2 text-zinc-600">{c.major || app?.major || '—'}</td>
                  <td className="px-3 py-2 text-center text-zinc-500">{s.personalCount}P · {s.professionalCount}Pr</td>
                  <td className="px-3 py-2 text-center">
                    {isOut ? (
                      <RestoreButton onRestore={() => board.restore(c.id)} />
                    ) : (
                      <MoveButtons index={i} onMove={(direction) => setPending({ id: c.id, name: `${c.first_name} ${c.last_name}`, direction })} />
                    )}
                  </td>
                </tr>
                {expanded === c.id && (
                  <tr className="border-b border-zinc-100 bg-zinc-50">
                    <td colSpan={15} className="px-4 py-3 text-left">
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
                      {[...board.allMoves.filter((m) => (m.board === 'holistic' && m.subject_key === c.id) || (m.board === 'app' && m.subject_key === app?.id))].map((m) => (
                        <p key={m.id} className="mt-2 text-sm text-zinc-600 whitespace-normal">
                          <span className="font-medium text-amber-700">Moved {m.direction} ({m.board === 'app' ? 'App Rankings' : 'Holistic'}):</span> {m.note}
                        </p>
                      ))}
                    </td>
                  </tr>
                )}
                {!isOut && i === lineAt - 1 && i < rows.length - 1 && <CutLineRow colSpan={15} cut={lineAt} />}
              </Fragment>
              )
            })}
          </tbody>
        </table>
        {all.length === 0 && <p className="text-sm text-zinc-400 px-4 py-6">No candidates.</p>}
      </div>

      <section className="mt-8">
        <h3 className="text-base font-semibold text-zinc-900 mb-1">Move notes</h3>
        <p className="text-sm text-zinc-500 mb-3">Every manual move from App Rankings and Holistic Review, newest first.</p>
        {board.error && <p className="text-sm text-red-600 mb-3">{board.error}</p>}
        {board.allMoves.length === 0 ? (
          <p className="text-sm text-zinc-400">No moves yet. Use ▲ on a row to move someone up, or ▼ to take them out of the process; you&apos;ll be asked for a note.</p>
        ) : (
          <div className="rounded-lg border border-zinc-200 bg-white divide-y divide-zinc-100">
            {[...board.allMoves].reverse().map((m) => (
              <div key={m.id} className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm text-zinc-900">
                    <span className="font-semibold">{nameOf(m.board, m.subject_key)}</span>
                    <span className="text-zinc-500"> {m.direction === 'down' ? 'moved down (out of the process)' : 'moved up'} on {m.board === 'app' ? 'App Rankings' : 'Holistic Review'}</span>
                    <span className="ml-2 text-xs text-zinc-400">{new Date(m.created_at).toLocaleString()}</span>
                  </p>
                  <p className="text-sm text-zinc-700 mt-0.5">{m.note}</p>
                </div>
                <button onClick={() => board.undo(m.id)} className="text-xs text-red-500 shrink-0">Undo</button>
              </div>
            ))}
          </div>
        )}
      </section>

      {pending && (
        <MoveNoteDialog
          name={pending.name}
          direction={pending.direction}
          onCancel={() => setPending(null)}
          onSubmit={async (note) => {
            await board.move(pending.id, pending.direction, note)
            setPending(null)
          }}
        />
      )}
    </div>
  )
}

function Score({ v, bold }: { v: number | null; bold?: boolean }) {
  return (
    <td className={`px-3 py-2 text-center tabular-nums ${bold ? 'font-semibold' : ''} text-zinc-900`} style={{ backgroundColor: heat(v) }}>
      {fmt(v)}
    </td>
  )
}
