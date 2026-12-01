import { useEffect, useState } from 'react'

const Q = '(min-width: 768px)'

/** Live `md` breakpoint check (re-renders on resize across 768px). */
export function useIsDesktop() {
  const [d, setD] = useState(() => window.matchMedia(Q).matches)
  useEffect(() => {
    const m = window.matchMedia(Q)
    const h = () => setD(m.matches)
    m.addEventListener('change', h)
    return () => m.removeEventListener('change', h)
  }, [])
  return d
}
