import { useId } from 'react'

export function FormField({ label, hint, error, required, children }) {
  const controlId = useId()
  const hintId = hint ? `${controlId}-hint` : undefined
  const errorId = error ? `${controlId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="field">
      <label htmlFor={controlId} className="field-label">
        {label}
        {required && (
          <span style={{ color: 'var(--danger)', marginInlineStart: '0.2rem' }} aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && (
        <span id={hintId} className="field-hint">
          {hint}
        </span>
      )}
      {typeof children === 'function'
        ? children({
            id: controlId,
            'aria-describedby': describedBy,
            'aria-invalid': error ? 'true' : undefined,
            required,
          })
        : children}
      {error && (
        <span id={errorId} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
