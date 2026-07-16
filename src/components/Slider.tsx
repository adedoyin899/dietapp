import { useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface SliderProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'value'> {
  label: string
  value: number
  onChange: (next: number) => void
  /** Formats the displayed value, e.g. (v) => `${v} min`. */
  format?: (value: number) => string
}

/** Native range input: keyboard (arrows/home/end) and AT support for free. */
export function Slider({ label, value, onChange, format, id: idProp, className, ...rest }: SliderProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-text">
          {label}
        </label>
        <span className="text-sm text-text-muted" aria-hidden="true">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        id={id}
        type="range"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn('h-11 w-full cursor-pointer disabled:pointer-events-none disabled:opacity-50')}
        style={{ accentColor: 'var(--primary)' }}
        {...rest}
      />
    </div>
  )
}
