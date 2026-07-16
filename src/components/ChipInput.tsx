import { useId, useState } from 'react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/cn'

export interface ChipInputProps {
  label: string
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  hint?: string
  className?: string
}

/**
 * Free multi-entry chips: type, press Enter or Add, remove per chip.
 * Entries are deduplicated case-insensitively.
 */
export function ChipInput({ label, value, onChange, placeholder, hint, className }: ChipInputProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const [draft, setDraft] = useState('')

  const add = () => {
    const entry = draft.trim()
    if (!entry) return
    const exists = value.some((v) => v.toLowerCase() === entry.toLowerCase())
    if (!exists) onChange([...value, entry])
    setDraft('')
  }

  const remove = (item: string) => onChange(value.filter((v) => v !== item))

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-text">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={draft}
          placeholder={placeholder}
          aria-describedby={hint ? hintId : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
          className={cn(
            'w-full min-h-touch rounded-md border border-border bg-surface px-4 text-base text-text',
            'placeholder:text-text-muted transition-colors duration-150 ease-out hover:border-text-muted',
          )}
        />
        <button
          type="button"
          onClick={add}
          className={cn(
            'min-h-touch shrink-0 rounded-md border border-border bg-surface px-4 text-sm font-semibold text-text',
            'transition-colors duration-150 ease-out hover:bg-surface-secondary',
          )}
        >
          Add
        </button>
      </div>
      {hint && (
        <p id={hintId} className="mt-2 text-sm text-text-muted">
          {hint}
        </p>
      )}
      {value.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {value.map((item) => (
            <li
              key={item}
              className="inline-flex items-center gap-1 rounded-pill bg-surface-secondary py-1 pl-3 pr-1 text-sm font-medium text-text"
            >
              {item}
              {/* p-3 + 16px icon = 40px hit area: inline-target exception,
                  above the WCAG 2.2 AA 24px minimum. */}
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => remove(item)}
                className="inline-flex items-center justify-center rounded-full p-3 text-text-muted transition-colors duration-150 ease-out hover:bg-surface hover:text-text"
              >
                <Icon icon={Cancel01Icon} size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
