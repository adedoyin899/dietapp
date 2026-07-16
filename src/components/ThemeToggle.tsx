import { useRef } from 'react'
import { ComputerIcon, Moon02Icon, Sun03Icon } from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from '@/components/Icon'
import { useThemeStore } from '@/app/theme'
import type { ThemePreference } from '@/data/types'
import { cn } from '@/lib/cn'

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: IconSvgElement }> = [
  { value: 'light', label: 'Light', icon: Sun03Icon },
  { value: 'system', label: 'System', icon: ComputerIcon },
  { value: 'dark', label: 'Dark', icon: Moon02Icon },
]

/**
 * Three-way theme control (light / system / dark) as a radiogroup.
 * Roving tabindex; arrow keys move and select. Selection is shown by
 * fill + icon + text label (never color alone).
 */
export function ThemeToggle({ className }: { className?: string }) {
  const preference = useThemeStore((s) => s.preference)
  const setPreference = useThemeStore((s) => s.setPreference)
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    let next: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % OPTIONS.length
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
      next = (index - 1 + OPTIONS.length) % OPTIONS.length
    if (next === null) return
    event.preventDefault()
    const option = OPTIONS[next]
    if (!option) return
    setPreference(option.value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn('inline-flex gap-1 rounded-md border border-border bg-surface p-1', className)}
    >
      {OPTIONS.map((option, index) => {
        const checked = preference === option.value
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => setPreference(option.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              'inline-flex min-h-touch items-center gap-2 rounded-sm px-3 text-sm font-medium',
              'transition-colors duration-150 ease-out',
              checked
                ? 'bg-primary text-primary-fg'
                : 'text-text-muted hover:bg-surface-secondary hover:text-text',
            )}
          >
            <Icon icon={option.icon} size={16} />
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
