import { useCallback, useEffect, useState } from 'react'
import { addMove, deleteMove, DEFAULT_CUT, loadCuts, loadMoves, saveCut, type Board, type RankMove } from './rankMoves'

/** Move log (all boards) plus the cut line for one board. */
export function useRankBoard(board: Board) {
  const [allMoves, setAllMoves] = useState<RankMove[]>([])
  const [cut, setCutState] = useState(DEFAULT_CUT[board])
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      const [moves, cuts] = await Promise.all([loadMoves(), loadCuts()])
      setAllMoves(moves)
      setCutState(cuts[board])
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    }
  }, [board])

  useEffect(() => {
    reload()
  }, [reload])

  const setCut = useCallback(
    async (n: number) => {
      setCutState(n)
      try {
        await saveCut(board, n)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong')
      }
    },
    [board],
  )

  const move = useCallback(
    async (subject_key: string, direction: 'up' | 'down', note: string) => {
      await addMove({ board, subject_key, direction, note })
      await reload()
    },
    [board, reload],
  )

  const undo = useCallback(
    async (id: string) => {
      await deleteMove(id)
      await reload()
    },
    [reload],
  )

  // Bring someone back into the ranking by undoing the move that took them out.
  const restore = useCallback(
    async (subject_key: string) => {
      const out = [...allMoves].reverse().find((m) => m.board === board && m.subject_key === subject_key && m.direction === 'down')
      if (out) await undo(out.id)
    },
    [allMoves, board, undo],
  )

  return { allMoves, moves: allMoves.filter((m) => m.board === board), cut, setCut, move, undo, restore, error }
}
