import { useCallback, useState } from 'react'

function createRequestKey(): string {
  return crypto.randomUUID()
}

export function useRequestKey() {
  const [requestKey, setRequestKey] = useState(createRequestKey)

  const regenerateRequestKey = useCallback(() => {
    setRequestKey(createRequestKey())
  }, [])

  return { requestKey, regenerateRequestKey }
}
