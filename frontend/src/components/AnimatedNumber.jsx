import { useEffect, useRef, useState } from 'react'

export default function AnimatedNumber({ value, formatter = (n) => Math.round(n).toString(), duration = 520 }) {
  const [display, setDisplay] = useState(value)
  const prevRef = useRef(value)

  useEffect(() => {
    const start = prevRef.current
    const end = value
    if (start === end) return

    let frameId
    const startTime = performance.now()

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = start + (end - start) * eased
      setDisplay(current)

      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      } else {
        prevRef.current = end
        setDisplay(end)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [value, duration])

  return <>{formatter(display)}</>
}
