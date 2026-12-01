import { get, set } from 'idb-keyval'
import { BRAND } from '../../constants/brand'
import { emit } from '../../lib/bus'
import type { MediaService, NotificationService, RecentSearch, SearchService } from '../types'
import { clone, delay, getDB, persist, uid } from './db'

export const localNotifications: NotificationService = {
  async list(meId) {
    await delay(100)
    return clone(getDB().notifications.filter((n) => n.userId === meId).sort((a, b) => b.createdAt - a.createdAt))
  },
  async unreadCount(meId) {
    return getDB().notifications.filter((n) => n.userId === meId && !n.read).length
  },
  async markAllRead(meId) {
    let changed = false
    getDB().notifications.forEach((n) => {
      if (n.userId === meId && !n.read) {
        n.read = true
        changed = true
      }
    })
    if (changed) {
      persist()
      emit('notifications')
    }
  },
}

const same = (a: RecentSearch, b: RecentSearch) =>
  a.kind === b.kind &&
  (a.kind === 'user' ? a.userId === (b as typeof a).userId : a.kind === 'tag' ? a.tag === (b as typeof a).tag : a.q === (b as typeof a).q)

export const localSearch: SearchService = {
  async search(q) {
    await delay(150)
    const db = getDB()
    const s = q.trim().toLowerCase().replace(/^[@#]/, '')
    if (!s) return { users: [], tags: [], places: [] }
    const users = db.users
      .filter((u) => u.username.includes(s) || u.fullName.toLowerCase().includes(s))
      .sort((a, b) => Number(b.username.startsWith(s)) - Number(a.username.startsWith(s)) || b.followers.length - a.followers.length)
      .slice(0, 30)
    const tagCounts = new Map<string, number>()
    db.posts.forEach((p) => p.caption.match(/#[\p{L}\d_]+/gu)?.forEach((t) => tagCounts.set(t.slice(1).toLowerCase(), (tagCounts.get(t.slice(1).toLowerCase()) ?? 0) + 1)))
    const tags = [...tagCounts].filter(([t]) => t.includes(s)).map(([tag, count]) => ({ tag, count: count * 1373 })).slice(0, 10)
    const places = [...new Set(db.posts.map((p) => p.location).filter((l): l is string => !!l && l.toLowerCase().includes(s)))].slice(0, 5)
    return { users: clone(users), tags, places }
  },
  async recent(meId) {
    return clone(getDB().recents[meId] ?? [])
  },
  async addRecent(meId, item) {
    const db = getDB()
    db.recents[meId] = [item, ...(db.recents[meId] ?? []).filter((x) => !same(x, item))].slice(0, 20)
    persist()
    emit('search')
  },
  async removeRecent(meId, item) {
    const db = getDB()
    db.recents[meId] = (db.recents[meId] ?? []).filter((x) => !same(x, item))
    persist()
    emit('search')
  },
  async clearRecent(meId) {
    getDB().recents[meId] = []
    persist()
    emit('search')
  },
}

const urlCache = new Map<string, string>()
export const localMedia: MediaService = {
  async put(blob) {
    const key = uid('m')
    await set(`${BRAND.storageKey}:media:${key}`, blob)
    urlCache.set(`idb:${key}`, URL.createObjectURL(blob))
    return `idb:${key}`
  },
  async resolve(ref) {
    if (!ref.startsWith('idb:')) return ref
    const hit = urlCache.get(ref)
    if (hit) return hit
    const blob = await get<Blob>(`${BRAND.storageKey}:media:${ref.slice(4)}`)
    if (!blob) return ''
    const url = URL.createObjectURL(blob)
    urlCache.set(ref, url)
    return url
  },
}
