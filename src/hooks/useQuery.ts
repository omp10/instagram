import { useCallback, useEffect, useRef, useState } from 'react'
import { subscribe, type Topic } from '../lib/bus'

/**
 * Run an async loader, re-running it when `deps` change or when any of
 * `topics` is emitted by a service. Keeps showing the previous data while refreshing.
 */
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[], topics: Topic[] = []) {
  const [data, setData] = useState<T | undefined>(undefined)
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState(true)
  const fnRef = useRef(fn)
  fnRef.current = fn
  const seq = useRef(0)

  const run = useCallback(() => {
    const id = ++seq.current
    fnRef.current().then(
      (d) => {
        if (id !== seq.current) return
        setData(d)
        setError(null)
        setLoading(false)
      },
      (e: Error) => {
        if (id !== seq.current) return
        setError(e)
        setLoading(false)
      },
    )
  }, [])

  useEffect(() => {
    setLoading(true)
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  const topicKey = topics.join(',')
  useEffect(() => {
    if (!topicKey) return
    return subscribe(topicKey.split(',') as Topic[], run)
  }, [topicKey, run])

  return { data, error, loading, refresh: run, setData }
}
