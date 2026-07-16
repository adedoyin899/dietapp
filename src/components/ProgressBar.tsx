import { cn } from '@/lib/cn'

export type ProgressTone = 'primary' | 'success' | 'warning' | 'danger'

const toneClasses: Record<ProgressTone, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

export interface ProgressBarProps {
  value: number
  max?: number
  /** Accessible name, e.g. "Onboarding progress". */
  label: string
  tone?: ProgressTone
  className?: string
}

export function ProgressBar({ value, max = 100, label, tone = 'primary', className }: ProgressBarProps) {
  const clamped = Math.min(Math.max(value, 0), max)
  const percent = max === 0 ? 0 : (clamped / max) * 100
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      className={cn('h-2 w-full overflow-hidden rounded-pill bg-surface-secondary', className)}
    >
      <div
        className={cn('h-full rounded-pill transition-[width] duration-300 ease-out', toneClasses[tone])}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
