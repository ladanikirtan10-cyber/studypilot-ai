import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

/** Honours both the OS preference and the in-app Appearance setting. */
export function useReducedMotionPref(): boolean {
  const os = useMediaQuery('(prefers-reduced-motion: reduce)')
  const app = useSyncExternalStore(
    (cb) => {
      const o = new MutationObserver(cb)
      o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
      return () => o.disconnect()
    },
    () => document.documentElement.dataset.motion === 'reduced',
  )
  return os || app
}

export function useInView<T extends HTMLElement>(margin = '120px') {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const o = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin })
    o.observe(ref.current)
    return () => o.disconnect()
  }, [margin])
  return { ref, inView }
}
