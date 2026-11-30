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
 * Replay the move log on top of the score order: each move swaps one person
 * with their neighbour. Replaying (instead of storing positions) means the log
 * is also the audit trail.
 */
export function applyMoves(order: string[], moves: RankMove[]): string[] {
  const out = [...order]
  for (const m of moves) {
    const i = out.indexOf(m.subject_key)
    if (i < 0) continue
    const j = m.direction === 'up' ? i - 1 : i + 1
    if (j < 0 || j >= out.length) continue
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
