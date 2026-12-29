import { useEffect, useState } from 'react'
import { formatCurrency, formatSku, getStockMeta } from '../utils/format'
import Barcode from './Barcode'
import { CloseIcon } from './Icons'

const EMPTY_FORM = {
  id: '',
  name: '',
  description: '',
  price: '',
  quantity: '',
}

function buildInitialForm(mode, initialProduct, suggestedId) {
  if (mode === 'edit' && initialProduct) {
    return {
      id: String(initialProduct.id),
      name: initialProduct.name ?? '',
      description: initialProduct.description ?? '',
      price: String(initialProduct.price ?? ''),
      quantity: String(initialProduct.quantity ?? ''),
    }
  }
  return {
    ...EMPTY_FORM,
    id: suggestedId ? String(suggestedId) : '',
  }
}

export default function ProductModal({
  mode,
  initialProduct,
  suggestedId,
  existingIds,
  saving,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => buildInitialForm(mode, initialProduct, suggestedId))
  const [error, setError] = useState('')
  const [shakeKey, setShakeKey] = useState(0)

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const priceNum = Number(form.price)
  const qtyNum = Number(form.quantity)
  const hasCalc = form.price !== '' && form.quantity !== '' && Number.isFinite(priceNum) && Number.isFinite(qtyNum)
  const lineTotal = hasCalc ? Math.max(0, priceNum) * Math.max(0, Math.floor(qtyNum)) : 0
  const stock = getStockMeta(qtyNum || 0)

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    if (error) setError('')
  }

  const triggerError = (msg) => {
    setError(msg)
    setShakeKey((k) => k + 1)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const idInt = Number(form.id)
    const parsedPrice = Number(form.price)
    const parsedQty = Number(form.quantity)

    if (!form.id.trim() || !Number.isInteger(idInt) || idInt <= 0) {
      return triggerError('Product ID must be a positive whole number.')
    }
    if (mode === 'create' && existingIds.includes(idInt)) {
      return triggerError(`SKU #${idInt} is already indexed.`)
    }
    if (!form.name.trim()) {
      return triggerError('Enter a product name.')
    }
    if (form.price === '' || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return triggerError('Enter a valid price (0 or higher).')
    }
    if (form.quantity === '' || !Number.isInteger(parsedQty) || parsedQty < 0) {
      return triggerError('Quantity must be a whole number (0 or higher).')
    }

    onSubmit({
      id: idInt,
      name: form.name.trim(),
      description: form.description.trim() || 'No description provided.',
      price: Number(parsedPrice.toFixed(2)),
      quantity: parsedQty,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
    >
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="anim-backdrop fixed inset-0 bg-black/70 backdrop-blur-xs cursor-pointer"
      />

      <div
        key={shakeKey}
        className={`anim-modal relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-line-strong bg-panel shadow-2xl shadow-black/60 ${
          error && shakeKey > 0 ? 'anim-shake' : ''
        }`}
      >
        {/* Top Volt Accent Rule */}
        <div className="h-[2px] w-full bg-gradient-to-r from-volt via-mint to-transparent" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-volt uppercase">
              {mode === 'edit' ? `Modify Record · ${formatSku(initialProduct?.id)}` : 'Create SKU Entry'}
            </p>
            <h2 id="modal-heading" className="mt-0.5 font-display text-xl font-semibold text-chalk">
              {mode === 'edit' ? 'Edit product' : 'Register new product'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-snap rounded-md border border-line bg-surface p-1.5 text-pewter hover:border-line-strong hover:text-chalk cursor-pointer"
            aria-label="Close dialog"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Live Barcode Strip */}
          <div className="mb-5 flex flex-col gap-3 rounded-lg border border-line bg-void px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:w-44">
              <Barcode value={form.id || '0'} height={28} className="text-chalk/85" />
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-pewter">{formatSku(form.id || 0)}</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium ${stock.badgeClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${stock.dotClass}`} />
                {stock.label}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="sku-id" className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-pewter">
                ID
              </label>
              <input
                id="sku-id"
                type="number"
                min="1"
                step="1"
                value={form.id}
                disabled={mode === 'edit'}
                onChange={handleChange('id')}
                placeholder="109"
                className="w-full rounded-md border border-line bg-surface px-3 py-2.5 font-mono text-sm text-chalk placeholder:text-graphite focus:border-volt focus:outline-none focus:ring-2 focus:ring-volt/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sku-name" className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-pewter">
                Product Name
              </label>
              <input
                id="sku-name"
                type="text"
                autoFocus
                value={form.name}
                onChange={handleChange('name')}
                placeholder="e.g. Anodized Aluminum Monitor Stand"
                className="w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-chalk placeholder:text-graphite focus:border-volt focus:outline-none focus:ring-2 focus:ring-volt/20 transition-all"
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="sku-desc" className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-pewter">
              Description
            </label>
            <textarea
              id="sku-desc"
              rows={2}
              value={form.description}
              onChange={handleChange('description')}
              placeholder="Key specs, finish, or warehouse notes..."
              className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-chalk placeholder:text-graphite focus:border-volt focus:outline-none focus:ring-2 focus:ring-volt/20 transition-all"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="sku-price" className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-pewter">
                Unit Price ($)
              </label>
              <input
                id="sku-price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange('price')}
                placeholder="0.00"
                className="w-full rounded-md border border-line bg-surface px-3 py-2.5 font-mono text-sm text-chalk placeholder:text-graphite focus:border-volt focus:outline-none focus:ring-2 focus:ring-volt/20 transition-all"
              />
            </div>

            <div>
              <label htmlFor="sku-qty" className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-pewter">
                Quantity
              </label>
              <input
                id="sku-qty"
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={handleChange('quantity')}
                placeholder="0"
                className="w-full rounded-md border border-line bg-surface px-3 py-2.5 font-mono text-sm text-chalk placeholder:text-graphite focus:border-volt focus:outline-none focus:ring-2 focus:ring-volt/20 transition-all"
              />
            </div>

            <div className="flex flex-col justify-end">
              <div className="rounded-md border border-line bg-void px-3 py-2">
                <p className="font-mono text-[10px] tracking-[0.12em] text-graphite uppercase">
                  Total Value
                </p>
                <p className="font-mono text-sm font-semibold text-volt tabular-nums">
                  {formatCurrency(lineTotal)}
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-md border border-coral/35 bg-coral-soft px-3.5 py-2 font-mono text-xs text-coral">
              {error}
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-snap rounded-md border border-line bg-surface px-4 py-2 text-xs font-medium text-pewter hover:border-line-strong hover:text-chalk cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-snap rounded-md bg-volt px-5 py-2 text-xs font-semibold text-volt-ink hover:bg-volt-hover disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : mode === 'edit' ? 'Save changes' : 'Create SKU'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
