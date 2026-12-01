const M = 60_000
const H = 60 * M
const D = 24 * H
const W = 7 * D

/** Short relative time like the reference feed: "5m", "3h", "2d", "4w". */
export function ago(ts: number, now = Date.now()): string {
  const d = Math.max(0, now - ts)
  if (d < M) return `${Math.max(1, Math.floor(d / 1000))}s`
  if (d < H) return `${Math.floor(d / M)}m`
  if (d < D) return `${Math.floor(d / H)}h`
  if (d < W) return `${Math.floor(d / D)}d`
  if (d < 52 * W) return `${Math.floor(d / W)}w`
  return `${Math.floor(d / (52 * W))}y`
}

/** Long form used under post details: "3 hours ago", "November 2". */
export function agoLong(ts: number, now = Date.now()): string {
  const d = now - ts
  if (d < M) return 'Just now'
  if (d < H) return `${Math.floor(d / M)} minute${Math.floor(d / M) === 1 ? '' : 's'} ago`
  if (d < D) return `${Math.floor(d / H)} hour${Math.floor(d / H) === 1 ? '' : 's'} ago`
  if (d < W) return `${Math.floor(d / D)} day${Math.floor(d / D) === 1 ? '' : 's'} ago`
  const date = new Date(ts)
  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) })
}

export function bucket(ts: number, now = Date.now()): 'Today' | 'This week' | 'This month' | 'Earlier' {
  const d = now - ts
  if (d < D) return 'Today'
  if (d < W) return 'This week'
  if (d < 30 * D) return 'This month'
  return 'Earlier'
}
