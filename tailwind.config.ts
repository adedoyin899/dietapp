import type { Config } from 'tailwindcss'

/**
 * Foodizo design-system registration.
 *
 * Colors are thin aliases over the CSS-variable semantic tokens in
 * src/styles/globals.css — the single source of truth. Components use
 * these classes (bg-bg, text-text, bg-primary, …) and never raw hex.
 *
 * Scale primitives (PRD §5.5–5.7):
 *   spacing      — 8-point scale (explicitly registered below)
 *   borderRadius — xs 4 / sm 8 / md 12 / lg 16 / xl 24 / pill 999
 *   boxShadow    — elevation levels 1–3
 */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // 8-point spacing scale. Keys follow Tailwind's px/4 convention.
    // 5 (20px) is an icon-sizing exception (PRD §5.10 input icons);
    // 11 (44px) exists for minimum touch targets.
    spacing: {
      0: '0px',
      px: '1px',
      1: '0.25rem', // 4
      2: '0.5rem', // 8
      3: '0.75rem', // 12
      4: '1rem', // 16
      5: '1.25rem', // 20 (icons only)
      6: '1.5rem', // 24
      8: '2rem', // 32
      10: '2.5rem', // 40
      11: '2.75rem', // 44 (touch target)
      12: '3rem', // 48
      16: '4rem', // 64
      20: '5rem', // 80
      24: '6rem', // 96
    },
    borderRadius: {
      none: '0px',
      xs: '4px',
      sm: '8px',
      md: '12px', // buttons & inputs
      lg: '16px', // cards
      xl: '24px',
      pill: '999px',
      full: '9999px',
    },
    boxShadow: {
      none: 'none',
      1: '0 1px 3px rgba(0,0,0,.08)', // cards
      2: '0 8px 24px rgba(0,0,0,.10)', // floating cards
      3: '0 24px 48px rgba(0,0,0,.18)', // modals
    },
    extend: {
      fontFamily: {
        sans: ['Spline Sans', 'sans-serif'],
      },
      colors: {
        bg: 'var(--bg)',
        surface: {
          DEFAULT: 'var(--surface)',
          secondary: 'var(--surface-secondary)',
        },
        text: {
          DEFAULT: 'var(--text)',
          muted: 'var(--text-muted)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          fg: 'var(--primary-fg)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          fg: 'var(--accent-fg)',
        },
        success: {
          DEFAULT: 'var(--success)',
          fg: 'var(--success-fg)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          fg: 'var(--warning-fg)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          fg: 'var(--danger-fg)',
        },
        border: 'var(--border)',
        divider: 'var(--divider)',
        focus: 'var(--focus)',
        overlay: 'var(--overlay)',
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
      // Motion: 150/200/300ms only, ease-out / ease-in-out (Tailwind's
      // default duration-150/200/300 and ease-out/ease-in-out cover this;
      // no bounce/elastic/overshoot easings are registered).
    },
  },
  plugins: [],
} satisfies Config
