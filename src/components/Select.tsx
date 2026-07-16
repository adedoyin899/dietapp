import { forwardRef, useId, type SelectHTMLAttributes } from 'react'
import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/cn'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  hint?: string
  error?: string
}

/** Native <select> for built-in keyboard & screen-reader behavior. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, id: idProp, className, children, disabled, ...rest },
  ref,
) {
  const autoId = useId()
  const id = idProp ?? autoId
  const messageId = `${id}-message`
  const message = error ?? hint

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-text">
        {label}
      </label>
      <div className="relative">
        <select
          ref={ref}
          id={id}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            'w-full min-h-touch appearance-none rounded-md border bg-surface px-4 pr-10 text-base text-text',
            'transition-colors duration-150 ease-out',
            'disabled:pointer-events-none disabled:bg-surface-secondary disabled:opacity-50',
            error ? 'border-danger' : 'border-border hover:border-text-muted',
          )}
          {...rest}
        >
          {children}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted">
          <Icon icon={ArrowDown01Icon} size={20} />
        </span>
      </div>
      {message && (
        <p id={messageId} className={cn('mt-2 text-sm', error ? 'text-danger' : 'text-text-muted')}>
          {message}
        </p>
      )}
    </div>
  )
})
