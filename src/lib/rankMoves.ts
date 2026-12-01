import { supabase } from './supabase'

// Manual SVP adjustments to the ranking boards. TEST tables only
// (rctest_rank_moves / rctest_settings, see migration 0008).

export type Board = 'app' | 'holistic'

export interface RankMove {
  id: string
  board: Board
  subject_key: string
  direction: 'up' | 'down'
  note: string
  created_at: string
}

export const DEFAULT_CUT: Record<Board, number> = { app: 60, holistic: 30 }

function fail(error: { message: string; code?: string } | null, what: string): void {
  if (!error) return
  const missing = error.code === '42P01' || error.code === 'PGRST205'
  throw new Error(
    missing ? 'The move tables do not exist yet. Run supabase/migrations/0008_rank_moves_test.sql.' : `${what}: ${error.message}`,
  )
}

export async function loadMoves(): Promise<RankMove[]> {
  const { data, error } = await supabase.from('rctest_rank_moves').select('*').order('created_at')
  fail(error, 'Load moves failed')
  return (data ?? []) as RankMove[]
}

export async function addMove(move: Omit<RankMove, 'id' | 'created_at'>): Promise<void> {
  const { error } = await supabase.from('rctest_rank_moves').insert(move)
  fail(error, 'Move failed')
}

export async function deleteMove(id: string): Promise<void> {
  const { error } = await supabase.from('rctest_rank_moves').delete().eq('id', id)
  fail(error, 'Undo failed')
}

export async function loadCuts(): Promise<Record<Board, number>> {
  const { data, error } = await supabase.from('rctest_settings').select('key, value')
  fail(error, 'Load settings failed')
  const cuts = { ...DEFAULT_CUT }
  for (const row of data ?? []) {
    const n = parseInt(row.value, 10)
    if (row.key === 'cut_app' && n > 0) cuts.app = n
    if (row.key === 'cut_holistic' && n > 0) cuts.holistic = n
  }
  return cuts
}

export async function saveCut(board: Board, n: number): Promise<void> {
  const { error } = await supabase.from('rctest_settings').upsert({ key: `cut_${board}`, value: String(n) })
  fail(error, 'Save cut line failed')
}

/**
 * Replay the move log on top of the score order. "Up" swaps a person with the
 * one above them, except the first person under the cut line, who joins the top group as its last spot and pushes the line down by one. "Down" takes them out of the ranking entirely: they go to a
 * separate Moved Down list and are never compared with the people near them.
 * Replaying (instead of storing positions) means the log is also the audit trail.
 */
export function applyMoves(order: string[], moves: RankMove[], cut: number): { order: string[]; dropped: string[]; cut: number } {
  const out = [...order]
  let line = cut
  const dropped: string[] = []
  for (const m of moves) {
    if (dropped.includes(m.subject_key)) continue
    const i = out.indexOf(m.subject_key)
    if (i < 0) continue
    if (m.direction === 'down') {
      out.splice(i, 1)
      dropped.push(m.subject_key)
      continue
    }
    if (i === 0) continue
    // First person under the cut line moving up joins the list as the new last spot above it (31 if 30 are above); nobody is bumped.
    if (i === line) {
      line++
      continue
    }
    ;[out[i], out[i - 1]] = [out[i - 1], out[i]]
  }
  return { order: out, dropped, cut: line }
}

/** Test-only: wipe every move, note and saved cut line. */
export async function clearMovesAndCuts(): Promise<void> {
  const a = await supabase.from('rctest_rank_moves').delete().not('id', 'is', null)
  fail(a.error, 'Clear moves failed')
  const b = await supabase.from('rctest_settings').delete().not('key', 'is', null)
  fail(b.error, 'Clear settings failed')
}
