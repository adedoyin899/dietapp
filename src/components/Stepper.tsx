import { useId } from 'react'
import { MinusSignIcon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/cn'

export interface StepperProps {
  label: string
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  className?: string
}

/** Numeric stepper (e.g. servings). Buttons are 44×44; the field itself is editable. */
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  disabled,
  className,
}: StepperProps) {
  const id = useId()
  const clamp = (n: number) => Math.min(Math.max(n, min), max)

  const buttonClasses = cn(
    'inline-flex min-h-touch min-w-touch items-center justify-center rounded-md border border-border bg-surface text-text',
    'transition-colors duration-150 ease-out hover:bg-surface-secondary',
    'disabled:pointer-events-none disabled:opacity-50',
  )

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-text">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={disabled || value <= min}
          onClick={() => onChange(clamp(value - step))}
          className={buttonClasses}
        >
          <Icon icon={MinusSignIcon} size={20} />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          value={value}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(e) => {
            const parsed = Number(e.target.value)
            if (!Number.isNaN(parsed)) onChange(clamp(parsed))
          }}
          className={cn(
            'w-16 min-h-touch rounded-md border border-border bg-surface text-center text-base text-text',
            'transition-colors duration-150 ease-out',
            'disabled:pointer-events-none disabled:bg-surface-secondary disabled:opacity-50',
          )}
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={disabled || value >= max}
          onClick={() => onChange(clamp(value + step))}
          className={buttonClasses}
        >
          <Icon icon={PlusSignIcon} size={20} />
        </button>
      </div>
    </div>
  )
}
