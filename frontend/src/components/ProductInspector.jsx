import { useState } from 'react'
import { formatCurrency, formatSku, getStockMeta } from '../utils/format'
import Barcode from './Barcode'
import { CloseIcon, EditIcon, MinusIcon, PlusIcon, TrashIcon } from './Icons'

export default function ProductInspector({
  product,
  adjustingId,
  onClose,
  onEdit,
  onDelete,
  onAdjustQuantity,
}) {
  const [popKey, setPopKey] = useState(0)

  if (!product) {
    return (
      <aside className="hidden h-full w-80 shrink-0 flex-col items-center justify-center border-l border-line bg-panel/70 px-6 text-center xl:flex">
        <div className="rounded-lg border border-dashed border-line-strong p-4 text-graphite">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em]">No item selected</p>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-graphite">
          Click any row or press <kbd className="rounded border border-line bg-surface px-1 py-0.5 font-mono text-[10px] text-pewter">↑</kbd> /{' '}
          <kbd className="rounded border border-line bg-surface px-1 py-0.5 font-mono text-[10px] text-pewter">↓</kbd> to inspect specs, barcode, and adjust stock inline.
        </p>
      </aside>
    )
  }

  const stock = getStockMeta(product.quantity)
  const totalValue = (Number(product.price) || 0) * (Number(product.quantity) || 0)
  const busy = adjustingId === product.id

  const handleStep = (delta) => {
    const next = Math.max(0, (Number(product.quantity) || 0) + delta)
    if (next === product.quantity) return
    setPopKey((k) => k + 1)
    onAdjustQuantity(product, next)
  }

  return (
    <aside
      key={product.id}
      className="anim-inspector flex h-full w-full flex-col border-l border-line bg-panel lg:w-80 xl:w-[340px]"
    >
      {/* Inspector Header */}
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-xs bg-volt" />
          <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-pewter uppercase">
            Inspector
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn-snap rounded-md p-1 text-graphite hover:bg-elevated hover:text-chalk cursor-pointer"
          aria-label="Close inspector"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        {/* Barcode Card */}
        <div className="rounded-lg border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-medium text-chalk">{formatSku(product.id)}</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em] ${stock.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${stock.dotClass}`} />
              {stock.label}
            </span>
          </div>
          <div className="mt-3 rounded-md bg-void px-3 py-2.5 text-chalk/90">
            <Barcode value={product.id} height={38} />
          </div>
        </div>

        {/* Title & Description */}
        <div className="mt-5">
          <h2 className="font-display text-xl leading-snug font-semibold tracking-tight text-chalk">
            {product.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-pewter">
            {product.description || 'No description recorded for this SKU.'}
          </p>
        </div>

        {/* Inline Stock Stepper */}
        <div className="mt-6 rounded-lg border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.14em] text-graphite uppercase">
              Quick Stock Adjust
            </span>
            <span className="font-mono text-[10px] text-pewter">
              {stock.barWidth > 0 ? `${Math.round(stock.barWidth)}% cap` : 'empty'}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={busy || product.quantity <= 0}
              onClick={() => handleStep(-1)}
              className="btn-snap flex h-10 w-10 items-center justify-center rounded-md border border-line bg-elevated text-chalk hover:border-line-strong hover:bg-line disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              aria-label="Decrease quantity by 1"
            >
              <MinusIcon className="h-4 w-4" />
            </button>

            <div className="flex-1 text-center">
              <span
                key={`${product.id}-${popKey}`}
                className={`inline-block font-display text-3xl font-bold tracking-tight text-chalk tabular-nums ${
                  popKey > 0 ? 'anim-stepper-pop' : ''
                }`}
              >
                {product.quantity}
              </span>
              <span className="ml-1.5 font-mono text-[11px] text-graphite">units</span>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleStep(1)}
              className="btn-snap flex h-10 w-10 items-center justify-center rounded-md border border-line bg-elevated text-chalk hover:border-volt/50 hover:text-volt disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              aria-label="Increase quantity by 1"
            >
              <PlusIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-xs bg-void">
            <div
              className={`h-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${stock.barClass}`}
              style={{ width: `${stock.barWidth}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStep(5)}
              className="btn-snap rounded-md border border-line bg-void py-1.5 font-mono text-[11px] text-pewter hover:border-mint/40 hover:text-mint disabled:opacity-40 cursor-pointer"
            >
              +5 restock
            </button>
            <button
              type="button"
              disabled={busy || product.quantity <= 0}
              onClick={() => handleStep(-Math.min(5, product.quantity))}
              className="btn-snap rounded-md border border-line bg-void py-1.5 font-mono text-[11px] text-pewter hover:border-coral/40 hover:text-coral disabled:opacity-40 cursor-pointer"
            >
              -5 dispatch
            </button>
          </div>
        </div>

        {/* Spec Ledger */}
        <div className="mt-5 divide-y divide-line rounded-lg border border-line bg-surface">
          {[
            { label: 'Record ID', value: `#${product.id}` },
            { label: 'Unit Price', value: formatCurrency(Number(product.price)) },
            { label: 'Total Value', value: formatCurrency(totalValue), accent: true },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between px-4 py-3">
              <span className="font-mono text-[11px] text-graphite uppercase tracking-[0.08em]">
                {row.label}
              </span>
              <span
                className={`font-mono text-sm font-medium tabular-nums ${
                  row.accent ? 'text-volt' : 'text-chalk'
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center gap-2 border-t border-line bg-panel px-5 py-4">
        <button
          type="button"
          onClick={() => onEdit(product)}
          className="btn-snap inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-volt px-4 py-2.5 text-xs font-semibold text-volt-ink hover:bg-volt-hover cursor-pointer"
        >
          <EditIcon className="h-3.5 w-3.5" />
          Edit SKU
        </button>
        <button
          type="button"
          onClick={() => onDelete(product)}
          className="btn-snap inline-flex items-center justify-center rounded-md border border-line bg-surface p-2.5 text-pewter hover:border-coral/50 hover:bg-coral-soft hover:text-coral cursor-pointer"
          aria-label={`Delete ${product.name}`}
          title="Delete product"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    </aside>
  )
}
