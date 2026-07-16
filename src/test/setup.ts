import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
})

// jsdom has no ResizeObserver; Recharts' ResponsiveContainer requires it.
const globalWithRO = window as { ResizeObserver?: typeof ResizeObserver }
if (!globalWithRO.ResizeObserver) {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalWithRO.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
}

// jsdom has no matchMedia; the theme system guards on it but tests that
// exercise it need a stub.
if (!window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}
