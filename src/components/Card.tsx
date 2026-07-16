import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** Surface card: 16px radius (rounded-lg), elevation L1 (shadow-1). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-lg border border-border bg-surface p-6 shadow-1', className)}
      {...rest}
    />
  )
}
