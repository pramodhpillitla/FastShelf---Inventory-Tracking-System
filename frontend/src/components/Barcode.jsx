import { useMemo } from 'react'

export default function Barcode({ value, height = 34, className = '' }) {
  const bars = useMemo(() => {
    const seedStr = `FS-${value ?? '0'}`
    let hash = 2166136261
    for (let i = 0; i < seedStr.length; i += 1) {
      hash ^= seedStr.charCodeAt(i)
      hash = Math.imul(hash, 16777619)
    }

    const segments = []
    let x = 0
    // Start guard
    segments.push({ x, w: 2 }, { x: x + 4, w: 1 })
    x += 7

    for (let i = 0; i < 24; i += 1) {
      hash ^= hash << 13
      hash ^= hash >>> 17
      hash ^= hash << 5
      const mag = Math.abs(hash)
      const w = (mag % 3) + 1
      const gap = ((mag >>> 4) % 2) + 1.5
      segments.push({ x, w })
      x += w + gap
    }

    // End guard
    segments.push({ x, w: 1 }, { x: x + 3, w: 2 })
    x += 5

    return { segments, width: x }
  }, [value])

  return (
    <svg
      key={String(value)}
      viewBox={`0 0 ${bars.width} ${height}`}
      className={`anim-barcode w-full ${className}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {bars.segments.map((bar, idx) => (
        <rect
          key={idx}
          x={bar.x}
          y={0}
          width={bar.w}
          height={height}
          fill="currentColor"
          rx="0.4"
        />
      ))}
    </svg>
  )
}
