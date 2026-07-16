import { NavLink, Outlet } from 'react-router-dom'
import {
  Calendar03Icon,
  BookOpen01Icon,
  RefrigeratorIcon,
  UserIcon,
} from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from '@/components/Icon'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/cn'

const NAV_ITEMS: Array<{ to: string; label: string; icon: IconSvgElement; end?: boolean }> = [
  { to: '/', label: 'This Week', icon: Calendar03Icon, end: true },
  { to: '/recipes', label: 'Recipes', icon: BookOpen01Icon },
  { to: '/fridge', label: 'Fridge', icon: RefrigeratorIcon },
  { to: '/profile', label: 'Profile', icon: UserIcon },
]

/**
 * App chrome: top nav on ≥md screens, bottom tab bar on mobile.
 * NavLink handles aria-current="page"; active state uses fill + color,
 * not color alone.
 */
export function AppShell() {
  return (
    <div className="min-h-screen bg-bg">
      {/* Desktop top nav */}
      <header className="sticky top-0 z-40 hidden border-b border-border bg-surface md:block">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-6">
          <NavLink to="/" end className="flex items-center gap-2 text-lg font-bold text-text">
            <span aria-hidden="true">🥗</span> Foodizo
          </NavLink>
          <nav aria-label="Primary" className="flex flex-1 items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex min-h-touch items-center gap-2 rounded-md px-4 text-sm font-medium',
                    'transition-colors duration-150 ease-out',
                    isActive
                      ? 'bg-surface-secondary font-semibold text-primary'
                      : 'text-text-muted hover:bg-surface-secondary hover:text-text',
                  )
                }
              >
                <Icon icon={item.icon} size={20} />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6 md:pb-12">
        <Outlet />
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface md:hidden"
      >
        <div className="mx-auto flex max-w-5xl">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-touch flex-1 flex-col items-center justify-center gap-1 py-2 text-xs',
                  'transition-colors duration-150 ease-out',
                  isActive ? 'font-semibold text-primary' : 'text-text-muted',
                )
              }
            >
              <Icon icon={item.icon} size={24} />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
