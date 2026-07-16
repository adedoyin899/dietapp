import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type TagTone = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger'

/*
 * Tags use a tinted background (token mixed into the surface via color-mix)
 * with regular --text ink, so small-size text always passes AA in both themes
 * (≈12:1+). Solid token fills are avoided here because e.g. white-on-success
 * is only ≈3.1:1 — fine for large text/UI, a fail at tag size.
 * The colored dot is decorative; the label text carries the meaning
 * (PRD §5.12: never color alone).
 */
const toneVar: Record<TagTone, string | null> = {
  neutral: null,
  primary: '--primary',
  accent: '--accent',
  success: '--success',
  warning: '--warning',
  danger: '--danger',
}

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: TagTone
}

export function Tag({ tone = 'neutral', className, children, style, ...rest }: TagProps) {
  const variable = toneVar[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-pill px-3 py-1 text-sm font-medium text-text',
        tone === 'neutral' && 'bg-surface-secondary',
        className,
      )}
      style={
        variable
          ? { background: `color-mix(in srgb, var(${variable}) 16%, var(--surface))`, ...style }
          : style
      }
      {...rest}
    >
      {variable && (
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full"
          style={{ background: `var(${variable})` }}
        />
      )}
      {children}
    </span>
  )
}
