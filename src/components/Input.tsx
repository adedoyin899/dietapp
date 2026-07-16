import { forwardRef, useId, type InputHTMLAttributes } from 'react'
import { Alert02Icon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  /** Error message — sets aria-invalid and danger styling. */
  error?: string
  /** Success message (e.g. after validation). */
  successMessage?: string
}

/*
 * Contrast self-check: text on surface ≥10.9:1 ✅ both themes;
 * placeholder text-muted on surface ≥7.6:1 ✅; danger text on bg —
 * light ≈4.5:1 ✅ (borderline; keep error text ≥14px), dark ≈6.4:1 ✅.
 * Error/success are conveyed by icon + message, never border color alone.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, successMessage, id: idProp, className, disabled, ...rest },
  ref,
) {
  const autoId = useId()
  const id = idProp ?? autoId
  const messageId = `${id}-message`
  const message = error ?? successMessage ?? hint
  const describedBy = message ? messageId : undefined

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-text">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'w-full min-h-touch rounded-md border bg-surface px-4 text-base text-text',
          'placeholder:text-text-muted transition-colors duration-150 ease-out',
          'disabled:pointer-events-none disabled:bg-surface-secondary disabled:opacity-50',
          error ? 'border-danger' : 'border-border hover:border-text-muted',
        )}
        {...rest}
      />
      {message && (
        <p
          id={messageId}
          className={cn(
            'mt-2 flex items-center gap-1 text-sm',
            error ? 'text-danger' : successMessage ? 'text-text' : 'text-text-muted',
          )}
        >
          {error && <Icon icon={Alert02Icon} size={16} />}
          {!error && successMessage && (
            <span className="text-success">
              <Icon icon={CheckmarkCircle02Icon} size={16} />
            </span>
          )}
          {message}
        </p>
      )}
    </div>
  )
})
