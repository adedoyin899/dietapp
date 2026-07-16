import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'

/** PRD §5.10 icon sizes: 16 inline, 20 inputs, 24 buttons, 32 cards, 48 empty states. */
export type IconSize = 16 | 20 | 24 | 32 | 48

interface IconProps {
  icon: IconSvgElement
  size?: IconSize
  className?: string
  /** Accessible name. Omit for purely decorative icons (hidden from AT). */
  label?: string
}

export function Icon({ icon, size = 24, className, label }: IconProps) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={1.75}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  )
}

export type { IconSvgElement }
