import { useId } from 'react'
import { cn } from '@/lib/cn'

export interface SwitchProps {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
  className?: string
}

/**
 * Toggle switch (role="switch"). The whole row is one 44px-min hit target.
 * Track: primary when on (knob white, ≥5:1 vs track ✅), surface-secondary
 * when off with a border so state isn't conveyed by color alone (position
 * of the knob is the second cue).
 */
export function Switch({ label, checked, onChange, disabled, className }: SwitchProps) {
  const id = useId()
  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      <label htmlFor={id} className="text-base text-text">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'inline-flex min-h-touch min-w-touch items-center justify-center',
          'disabled:pointer-events-none disabled:opacity-50',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'flex h-6 w-11 items-center rounded-pill border p-px transition-colors duration-200 ease-in-out',
            checked ? 'border-primary bg-primary' : 'border-border bg-surface-secondary',
          )}
        >
          <span
            className={cn(
              'h-5 w-5 rounded-full bg-surface shadow-1 transition-transform duration-200 ease-in-out',
              checked && 'translate-x-5',
            )}
          />
        </span>
      </button>
    </div>
  )
}
