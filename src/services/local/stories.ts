import { emit } from '../../lib/bus'
import type { StoryItem, StoryService } from '../types'
import { clone, getDB, persist, uid } from './db'

const DAY = 24 * 3600_000
const live = (i: StoryItem) => Date.now() - i.createdAt < DAY

export const localStories: StoryService = {
  async tray(meId) {
    const db = getDB()
    const me = db.users.find((u) => u.id === meId)
    const following = new Set(me?.following ?? [])
    const list = db.stories
      .filter((s) => s.userId === meId || following.has(s.userId))
      .map((s) => ({ ...s, items: s.items.filter(live) }))
      .filter((s) => s.items.length)
    // Own story first, then unseen, then seen — newest first within each group.
    const seen = (s: (typeof list)[number]) => s.items.every((i) => i.viewers.includes(meId))
    list.sort((a, b) => {
      if (a.userId === meId) return -1
      if (b.userId === meId) return 1
      if (seen(a) !== seen(b)) return seen(a) ? 1 : -1
      return b.items.at(-1)!.createdAt - a.items.at(-1)!.createdAt
    })
    return clone(list)
  },
  async byUser(userId) {
    const s = getDB().stories.find((x) => x.userId === userId)
    if (!s) return null
    const items = s.items.filter(live)
    return items.length ? clone({ ...s, items }) : null
  },
  async add(userId, item) {
    const db = getDB()
    let s = db.stories.find((x) => x.userId === userId)
    if (!s) {
      s = { userId, items: [] }
      db.stories.push(s)
    }
    const full: StoryItem = { ...item, id: uid('s'), createdAt: Date.now(), viewers: [userId], likes: [] }
    s.items.push(full)
    persist()
    emit('stories')
    return clone(full)
  },
  async markSeen(itemId, userId) {
    for (const s of getDB().stories) {
      const it = s.items.find((i) => i.id === itemId)
      if (it && !it.viewers.includes(userId)) {
        it.viewers.push(userId)
        persist()
        emit('stories')
      }
    }
  },
  async toggleLike(itemId, userId) {
    const db = getDB()
    for (const s of db.stories) {
      const it = s.items.find((i) => i.id === itemId)
      if (!it) continue
      if (it.likes.includes(userId)) it.likes = it.likes.filter((x) => x !== userId)
      else {
        it.likes.push(userId)
        if (s.userId !== userId)
          db.notifications.push({ id: uid('n'), type: 'story_like', actorIds: [userId], userId: s.userId, createdAt: Date.now(), read: false })
      }
      persist()
      emit('stories', 'notifications')
    }
  },
  async highlights(userId) {
    return clone(getDB().highlights.filter((h) => h.userId === userId))
  },
}
