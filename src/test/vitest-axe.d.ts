import type { AxeMatchers } from 'vitest-axe/matchers'

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interface Assertion<T = any> extends AxeMatchers {
    // Marker so the interface isn't "empty" per lint; never used directly.
    __axeMatchers?: T
  }
  interface AsymmetricMatchersContaining extends AxeMatchers {
    __axeMatchers?: unknown
  }
}
