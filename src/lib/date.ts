/** Local today as an ISO date (YYYY-MM-DD). */
export function todayISO(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** ISO date (YYYY-MM-DD) of the Monday of the given date's week. */
export function mondayOfWeek(d: Date = new Date()): string {
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const offsetFromMonday = (utc.getUTCDay() + 6) % 7 // Mon=0 … Sun=6
  utc.setUTCDate(utc.getUTCDate() - offsetFromMonday)
  return utc.toISOString().slice(0, 10)
}
