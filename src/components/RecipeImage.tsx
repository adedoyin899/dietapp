import { useState } from 'react'
import { cn } from '@/lib/cn'

export interface RecipeImageProps {
  src?: string
  className?: string
  /** Emoji shown when there's no image or it fails to load (offline). */
  fallback?: string
}

/**
 * Decorative recipe thumbnail with a graceful fallback — never a broken-image
 * icon. Always aria-hidden: the adjacent recipe name carries the meaning.
 */
export function RecipeImage({ src, className, fallback = '🍽️' }: RecipeImageProps) {
  const [failed, setFailed] = useState(false)
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex items-center justify-center overflow-hidden bg-surface-secondary',
        className,
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-xl">{fallback}</span>
      )}
    </div>
  )
}
