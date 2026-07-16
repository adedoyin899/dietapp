import { Tick02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/cn'

export interface ChipOption {
  value: string
  label: string
}

export interface ChipGroupProps {
  /** Group label, rendered as the fieldset legend. */
  legend: string
  options: ChipOption[]
  value: string[]
  onChange: (next: string[]) => void
  disabled?: boolean
  className?: string
}

/**
 * Multi-select chips: toggle buttons with aria-pressed. Selection is shown
 * by a check icon AND the fill change — never color alone.
 * Selected: primary-fg on primary (light ≈5.1:1 ✅, dark ≈8.6:1 ✅).
 */
export function ChipGroup({ legend, options, value, onChange, disabled, className }: ChipGroupProps) {
  const toggle = (option: string) => {
    onChange(
      value.includes(option) ? value.filter((v) => v !== option) : [...value, option],
    )
  }

  return (
    <fieldset className={className} disabled={disabled}>
      <legend className="mb-2 text-sm font-medium text-text">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value.includes(option.value)
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => toggle(option.value)}
              className={cn(
                'inline-flex min-h-touch items-center gap-1 rounded-pill border px-4 text-sm font-medium',
                'transition-colors duration-150 ease-out',
                'disabled:pointer-events-none disabled:opacity-50',
                selected
                  ? 'border-primary bg-primary text-primary-fg'
                  : 'border-border bg-surface text-text hover:border-primary',
              )}
            >
              {selected && <Icon icon={Tick02Icon} size={16} />}
              {option.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
