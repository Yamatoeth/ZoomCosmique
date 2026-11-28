import { useEffect, useState } from 'react'

const query = '(prefers-reduced-motion: reduce)'

export const prefersReducedMotion = () => window.matchMedia?.(query).matches ?? false

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion)
  useEffect(() => {
    const media = window.matchMedia(query)
    const change = () => setReduced(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return reduced
}
