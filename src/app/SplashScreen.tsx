/** Shown while first-run initialization (seed + store hydration) completes. */
export function SplashScreen() {
  return (
    <div
      role="status"
      aria-label="Loading Foodizo"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg"
    >
      <span aria-hidden="true" className="text-4xl">
        🥗
      </span>
      <p className="text-lg font-semibold text-text">Foodizo</p>
      <p className="text-sm text-text-muted">Setting things up…</p>
    </div>
  )
}
