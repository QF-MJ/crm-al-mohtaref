import { useEffect, useRef } from 'react'

// Counts up from 0 once, writing straight to the DOM
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || value === 0) {
      node.textContent = String(value)
      return
    }
    const start = performance.now()
    const duration = 800
    let frame = 0
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration)
      node.textContent = String(Math.round((1 - Math.pow(1 - progress, 3)) * value))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <span ref={ref}>0</span>
}
