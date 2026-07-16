import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loading03Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'accent' | 'ghost' | 'danger'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  /** Shows a spinner, sets aria-busy and blocks interaction. */
  loading?: boolean
}

/*
 * Contrast self-check (see globals.css for full token audit):
 *   primary : primary-fg on primary   — light ≈5.1:1 ✅ · dark ≈8.6:1 ✅
 *   accent  : accent-fg on accent     — light ≈6.3:1 ✅ · dark ≈7.8:1 ✅
 *   ghost   : text on bg/surface      — ≥13:1 both themes ✅
 *   danger  : danger-fg on danger     — light ≈4.8:1 ✅ · dark ≈6.4:1 ✅
 * Focus ring: global :focus-visible outline (--focus).
 */
const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-fg hover:bg-primary-hover active:bg-primary-hover',
  accent: 'bg-accent text-accent-fg hover:bg-accent-hover active:bg-accent-hover',
  ghost: 'bg-transparent text-text hover:bg-surface-secondary active:bg-surface-secondary',
  danger: 'bg-danger text-danger-fg hover:opacity-90 active:opacity-80',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', loading = false, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  const isDisabled = disabled || loading
  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex min-h-touch select-none items-center justify-center gap-2 rounded-md px-6 text-base font-semibold',
        'transition-colors duration-150 ease-out',
        'disabled:pointer-events-none disabled:opacity-50',
        variantClasses[variant],
        className,
      )}
      {...rest}
    >
      {loading && (
        <span className="motion-reduce:animate-none animate-spin" data-testid="button-spinner">
          <Icon icon={Loading03Icon} size={20} />
        </span>
      )}
      {children}
    </button>
  )
})
