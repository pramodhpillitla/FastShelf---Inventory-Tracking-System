import { useEffect } from 'react'
import { formatSku } from '../utils/format'
import { AlertIcon } from './Icons'

export default function DeleteModal({ product, deleting, onCancel, onConfirm }) {
  useEffect(() => {
    if (!product) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [product, onCancel])

  if (!product) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-heading"
    >
      <button
        type="button"
        aria-label="Cancel deletion"
        onClick={onCancel}
        className="anim-backdrop fixed inset-0 bg-black/75 backdrop-blur-xs cursor-pointer"
      />
      <div className="anim-modal relative z-10 w-full max-w-sm overflow-hidden rounded-xl border border-coral/35 bg-panel shadow-2xl shadow-black/70">
        <div className="h-[2px] w-full bg-coral" />
        <div className="p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-coral/30 bg-coral-soft text-coral">
            <AlertIcon className="h-5 w-5" />
          </div>
          <h3 id="delete-heading" className="mt-4 font-display text-lg font-semibold text-chalk">
            Delete {formatSku(product.id)}?
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-pewter">
            <span className="font-medium text-chalk">{product.name}</span> will be permanently removed from your inventory index.
          </p>

          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="btn-snap rounded-md border border-line bg-surface px-4 py-2 text-xs font-medium text-pewter hover:border-line-strong hover:text-chalk cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => onConfirm(product)}
              className="btn-snap rounded-md bg-coral px-4 py-2 text-xs font-semibold text-void hover:bg-[#f47a73] disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Deleting...' : 'Delete SKU'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
