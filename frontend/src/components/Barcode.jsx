import { useEffect, useRef } from 'react'
import JsBarcode from 'jsbarcode'

export default function Barcode({ value, height = 40, showLabel = true }) {
  const svgRef = useRef(null)
  const code = `FS-${String(value ?? 0).padStart(4, '0')}`

  useEffect(() => {
    if (!svgRef.current) return
    JsBarcode(svgRef.current, code, {
      format: 'CODE128',
      lineColor: '#111111',
      background: '#FFFFFF',
      width: 2,
      height,
      margin: 10,
      displayValue: showLabel,
      font: 'IBM Plex Mono',
      fontSize: 12,
    })
  }, [code, height, showLabel])

  return (
    <div className="inline-flex max-w-full justify-center overflow-hidden rounded-md bg-white p-1">
      <svg ref={svgRef} className="h-auto max-w-full" />
    </div>
  )
}