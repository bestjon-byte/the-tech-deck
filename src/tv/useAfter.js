import { useState, useEffect } from 'react'

// false → true once `ms` have passed since this component appeared (0 = straight away).
export function useAfter(ms) {
  const [wait] = useState(ms)
  const [done, setDone] = useState(!ms)
  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setDone(true), wait)
    return () => clearTimeout(t)
  }, [wait])
  return done
}
