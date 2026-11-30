import { useCallback, useEffect, useState } from 'react'
import { EMPTY_RC_DATA, loadRcData, type RcData } from './rcTest'

export function useRcData() {
  const [data, setData] = useState<RcData>(EMPTY_RC_DATA)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      setData(await loadRcData())
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, loading, error, reload }
}
