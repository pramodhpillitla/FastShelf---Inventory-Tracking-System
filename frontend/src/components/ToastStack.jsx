import { AlertIcon, CheckIcon, CloseIcon } from './Icons'

const STYLES = {
  success: {
    border: 'border-mint/35',
    icon: 'bg-mint-soft text-mint',
    bar: 'bg-mint',
    Icon: CheckIcon,
  },
  error: {
    border: 'border-coral/40',
    icon: 'bg-coral-soft text-coral',
    bar: 'bg-coral',
    Icon: AlertIcon,
  },
  info: {
    border: 'border-amber/35',
    icon: 'bg-amber-soft text-amber',
    bar: 'bg-amber',
    Icon: AlertIcon,
  },
}

export default function ToastStack({ toasts, onDismiss }) {
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 sm:right-5 sm:left-auto sm:translate-x-0 sm:px-0"
    >
      {toasts.map((toast) => {
        const s = STYLES[toast.tone] ?? STYLES.success
        const Icon = s.Icon
        return (
          <div
            key={toast.id}
            className={`anim-toast pointer-events-auto relative overflow-hidden rounded-lg border bg-elevated px-3.5 py-3 shadow-2xl shadow-black/60 ${s.border}`}
          >
            <div className="flex items-start gap-2.5">
              <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm ${s.icon}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-chalk">{toast.title}</p>
                {toast.message && (
                  <p className="mt-0.5 font-mono text-[11px] text-pewter">{toast.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="rounded p-0.5 text-graphite hover:text-chalk cursor-pointer"
                aria-label="Dismiss"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="absolute right-0 bottom-0 left-0 h-[2px] bg-void">
              <div className={`anim-drain h-full w-full ${s.bar}`} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
