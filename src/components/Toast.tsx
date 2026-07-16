import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Alert02Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
} from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from '@/components/Icon'
import { ToastContext, type ToastOptions, type ToastTone } from '@/components/toastContext'
import { cn } from '@/lib/cn'

interface ToastItem extends Required<Omit<ToastOptions, 'description'>> {
  id: number
  description?: string
}

const toneIcon: Record<ToastTone, IconSvgElement> = {
  info: InformationCircleIcon,
  success: CheckmarkCircle02Icon,
  error: Alert02Icon,
}

/* Tone icons sit on --surface: success ≈3.1:1 (light) / ≈7.5:1 (dark),
 * danger ≈4.6:1 / ≈5.9:1, primary ≈4.9:1 / ≈7.9:1 — all ≥3:1 for
 * non-text UI ✅. Meaning is carried by the title text, not the icon color. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id))
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
  }, [])

  const toast = useCallback(
    ({ title, description, tone = 'info', duration = 5000 }: ToastOptions) => {
      const id = nextId.current++
      setToasts((current) => [...current, { id, title, description, tone, duration }])
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), duration),
      )
    },
    [dismiss],
  )

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((timer) => clearTimeout(timer))
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role={item.tone === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-md border border-border bg-surface p-4 shadow-2',
              'motion-safe:animate-[fade-up_200ms_ease-out]',
            )}
          >
            <span
              className={cn(
                item.tone === 'success' && 'text-success',
                item.tone === 'error' && 'text-danger',
                item.tone === 'info' && 'text-primary',
              )}
            >
              <Icon icon={toneIcon[item.tone]} size={20} />
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-text">{item.title}</p>
              {item.description && <p className="mt-1 text-sm text-text-muted">{item.description}</p>}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismiss(item.id)}
              className={cn(
                'inline-flex min-h-touch min-w-touch items-center justify-center rounded-md text-text-muted',
                'transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-text',
              )}
            >
              <Icon icon={Cancel01Icon} size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
