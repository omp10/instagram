import { BRAND } from '../../constants/brand'
import { createSeed, type DB } from '../../data/seed'

const KEY = `${BRAND.storageKey}:db`
const VERSION = 1

let db: DB | null = null
let saveTimer: number | undefined

export function getDB(): DB {
  if (db) return db
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DB
      if (parsed.version === VERSION) db = parsed
    }
  } catch {
    /* corrupted or unavailable storage: reseed */
  }
  if (!db) {
    db = createSeed()
    persist()
  }
  // Keep seeded demo stories "live" (stories expire after 24h).
  const now = Date.now()
  for (const s of db.stories)
    for (const it of s.items)
      if (/^s\d+$/.test(it.id) && now - it.createdAt > 20 * 3600_000) it.createdAt = now - ((now - it.createdAt) % (20 * 3600_000))
  return db
}

export function persist() {
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db))
    } catch {
      /* quota: keep in memory */
    }
  }, 120)
}

export function resetDB() {
  localStorage.removeItem(KEY)
  db = null
}

export const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

/** Simulated latency so loading states are realistic but snappy. */
export const delay = (ms = 0) => new Promise((r) => setTimeout(r, ms))

export const clone = <T,>(v: T): T => structuredClone(v)
