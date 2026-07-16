import { useId, useRef } from 'react'
import { Tick02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/cn'

export interface RadioOption<V extends string = string> {
  value: V
  label: string
  description?: string
}

export interface RadioGroupProps<V extends string = string> {
  label: string
  options: Array<RadioOption<V>>
  value: V | undefined
  onChange: (next: V) => void
  error?: string
  className?: string
}

/**
 * Single-select option cards (role=radiogroup). Roving tabindex; arrow keys
 * move and select. Selection shown by border + check icon, not color alone.
 */
export function RadioGroup<V extends string = string>({
  label,
  options,
  value,
  onChange,
  error,
  className,
}: RadioGroupProps<V>) {
  const errorId = useId()
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    let next: number | null = null
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % options.length
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft')
      next = (index - 1 + options.length) % options.length
    if (next === null) return
    event.preventDefault()
    const option = options[next]
    if (!option) return
    onChange(option.value)
    refs.current[next]?.focus()
  }

  return (
    <div className={className}>
      <div
        role="radiogroup"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="flex flex-col gap-2"
      >
        {options.map((option, index) => {
          const checked = value === option.value
          return (
            <button
              key={option.value}
              ref={(el) => {
                refs.current[index] = el
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked || (value === undefined && index === 0) ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cn(
                'flex min-h-touch items-center justify-between gap-3 rounded-md border px-4 py-3 text-left',
                'transition-colors duration-150 ease-out',
                checked
                  ? 'border-primary bg-surface-secondary'
                  : 'border-border bg-surface hover:border-primary',
              )}
            >
              <span>
                <span className={cn('block text-base text-text', checked && 'font-semibold')}>
                  {option.label}
                </span>
                {option.description && (
                  <span className="mt-1 block text-sm text-text-muted">{option.description}</span>
                )}
              </span>
              {checked && (
                <span className="text-primary">
                  <Icon icon={Tick02Icon} size={20} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
