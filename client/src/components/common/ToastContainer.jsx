import { X } from 'lucide-react'
import { useUI } from '../../hooks/useUI'

export function ToastContainer() {
  const { toasts, removeToast } = useUI()

  if (toasts.length === 0) return null

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.variant}`} role="status">
          <span>{toast.message}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss notification"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}
