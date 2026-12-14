import { useEffect, useState } from 'react'

export function useResource(request) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const current = { request, revision }
    request(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ ...current, data })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ ...current, error })
    })
    return () => controller.abort()
  }, [request, revision])

  const pending = result?.request !== request || result?.revision !== revision
  return { data: pending ? undefined : result.data, error: pending ? null : result.error,
    loading: pending, reload: () => setRevision(value => value + 1) }
}

export function useDebounced(value, delay = 240) {
  const [result, setResult] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setResult(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return result
}

