import { Fragment, useMemo, useState } from 'react'
import { CutLineInput, CutLineRow, MoveButtons, MoveNoteDialog, OutRow, RestoreButton } from '../../components/MoveNoteDialog'
import { applyMoves } from '../../lib/rankMoves'
import { useRankBoard } from '../../lib/useRankBoard'
import { fmt, heat } from '../../lib/scoreFormat'
import { mockAllScores } from '../../lib/mockScores'
import { buildRankings, REVIEWS_PER_APPLICATION, type RcData } from '../../lib/rcTest'
import type { Candidate } from '../../lib/types'

// App Rankings: same table layout as Holistic Review, but for the RC's
// application scores. Plain average of the scores each applicant received,
// then any manual SVP moves (each with a note) on top.

export function TestRankingsTab({
  data,
  candidates,
  reload,
  onOpenApplication,
}: {
  data: RcData
  candidates: Candidate[]
  reload: () => Promise<void>
  onOpenApplication: (applicationId: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<{ id: string; name: string; direction: 'up' | 'down' } | null>(null)
  const board = useRankBoard('app')

  async function mock() {
    if (!confirm('Fill in random scores for everyone? Existing scores are kept; only gaps are filled.')) return
    setBusy(true)
    try {
      setMessage(await mockAllScores(data, candidates))
      await reload()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  const [expanded, setExpanded] = useState<string | null>(null)
  const byScore = useMemo(() => buildRankings(data), [data])
  const { rows, droppedRows, lineAt } = useMemo(() => {
    const byId = new Map(byScore.map((r) => [r.application.id, r]))
    const { order, dropped, cut: lineAt } = applyMoves(byScore.map((r) => r.application.id), board.moves, board.cut)
    const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((r): r is NonNullable<typeof r> => !!r)
    return { rows: pick(order), droppedRows: pick(dropped), lineAt }
  }, [byScore, board.moves, board.cut])
  const all = [...rows, ...droppedRows]
  const scoredCount = rows.filter((r) => r.average != null).length
  const movedIds = new Set(board.moves.map((m) => m.subject_key))

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
        <h2 className="text-lg font-semibold text-zinc-900">App Rankings</h2>
        <div className="flex items-center gap-4 flex-wrap">
          <CutLineInput value={lineAt} onChange={(n) => board.setCut(n - (lineAt - board.cut))} />
          <button disabled={busy} onClick={mock} className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50">
            {busy ? 'Working…' : 'Mock Data'}
          </button>
        </div>
      </div>
      {message && <p className="text-sm text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 mb-3">{message}</p>}
      {board.error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">{board.error}</p>}
      <p className="text-sm text-zinc-500 mb-4">
        Plain average of the RC scores, highest first. {scoredCount}/{rows.length} applicants have at least one score. Use ▲ to move someone up a spot, or ▼ to take them out of the process
        (they move to the Moved Down list at the bottom). You&apos;ll be asked for a note, shown on Holistic Review. Click a row to see who gave which score.
      </p>
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="border-b border-zinc-200 text-center text-zinc-500">
              <th className="px-3 py-2.5 font-medium w-10">#</th>
              <th className="px-3 py-2.5 font-medium text-left">Name</th>
              <th className="px-3 py-2.5 font-medium text-left">Grad Date</th>
              <th className="px-3 py-2.5 font-medium text-center">Score 1</th>
              <th className="px-3 py-2.5 font-medium text-center">Score 2</th>
              <th className="px-3 py-2.5 font-medium text-center">Score 3</th>
              <th className="px-3 py-2.5 font-medium text-center">APP</th>
              <th className="px-3 py-2.5 font-medium text-left">Rushed Prior?</th>
              <th className="px-3 py-2.5 font-medium text-center">GPA</th>
              <th className="px-3 py-2.5 font-medium text-left">Major</th>
              <th className="px-3 py-2.5 font-medium text-center"># Reviews</th>
              <th className="px-3 py-2.5 font-medium text-center">Move</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {all.map((r, i) => {
              const isOut = i >= rows.length
              const a = r.application
              const grad = [a.grad_date, a.year_in_school && `(${a.year_in_school})`].filter(Boolean).join(' ')
              const name = `${a.first_name} ${a.last_name}`.trim() || a.code
              const below = !isOut && i >= lineAt
              return (
                <Fragment key={a.id}>
                  {i === rows.length && droppedRows.length > 0 && <OutRow colSpan={13} />}
                  <tr onClick={() => setExpanded(expanded === a.id ? null : a.id)} className={`border-b border-zinc-50 cursor-pointer hover:bg-zinc-50 ${isOut ? 'bg-zinc-50 opacity-60' : below ? 'opacity-70' : ''}`}>
                    <td className="px-3 py-2 text-zinc-400">{isOut ? '—' : i + 1}</td>
                    <td className="px-3 py-2 font-semibold text-zinc-900">
                      {name}
                      <span className="ml-2 text-xs font-normal text-zinc-400">{a.code}</span>
                      {isOut ? (
                        <span className="ml-2 rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-600">Moved down</span>
                      ) : (
                        movedIds.has(a.id) && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-700">Moved</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-zinc-600">{grad || '—'}</td>
                    {Array.from({ length: REVIEWS_PER_APPLICATION }, (_, k) => (
                      <Score key={k} v={r.scores[k]?.rating ?? null} />
                    ))}
                    <Score v={r.average} bold />
                    <td className="px-3 py-2 text-zinc-600">{a.rushed_prior ?? '—'}</td>
                    <td className="px-3 py-2 text-center text-zinc-600">{a.gpa ?? '—'}</td>
                    <td className="px-3 py-2 text-zinc-600">{a.major || '—'}</td>
                    <td className="px-3 py-2 text-center text-zinc-500">
                      {r.scores.length}/{REVIEWS_PER_APPLICATION}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {isOut ? (
                        <RestoreButton onRestore={() => board.restore(a.id)} />
                      ) : (
                        <MoveButtons index={i} onMove={(direction) => setPending({ id: a.id, name, direction })} />
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenApplication(a.id)
                        }}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        View application ›
                      </button>
                    </td>
                  </tr>
                  {expanded === a.id && (
                    <tr className="border-b border-zinc-100 bg-zinc-50">
                      <td colSpan={13} className="px-4 py-3 text-left">
                        {r.scores.length === 0 ? (
                          <p className="text-sm text-zinc-400">No scores yet.</p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {r.scores.map((s, k) => (
                              <span key={k} className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700">
                                {s.memberName} <span className="font-semibold text-zinc-900">{s.rating}</span>
                              </span>
                            ))}
                          </div>
                        )}
                        {board.moves.filter((m) => m.subject_key === a.id).map((m) => (
                          <p key={m.id} className="mt-2 text-sm text-zinc-600 whitespace-normal">
                            <span className="font-medium text-amber-700">Moved {m.direction}:</span> {m.note}
                          </p>
                        ))}
                      </td>
                    </tr>
                  )}
                  {!isOut && i === lineAt - 1 && i < rows.length - 1 && <CutLineRow colSpan={13} cut={lineAt} />}
                </Fragment>
              )
            })}
          </tbody>
        </table>
        {all.length === 0 && <p className="text-sm text-zinc-400 px-4 py-6">No applications yet.</p>}
      </div>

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
