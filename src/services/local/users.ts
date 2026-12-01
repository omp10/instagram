import { emit } from '../../lib/bus'
import type { AppNotification, UserService } from '../types'
import { clone, getDB, persist, uid } from './db'

const find = (id: string) => getDB().users.find((u) => u.id === id)

export const localUsers: UserService = {
  async get(id) {
    const u = find(id)
    return u ? clone(u) : null
  },
  async byUsername(username) {
    const u = getDB().users.find((x) => x.username.toLowerCase() === username.toLowerCase())
    return u ? clone(u) : null
  },
  async all() {
    return clone(getDB().users)
  },
  async many(ids) {
    const db = getDB()
    return clone(ids.map((id) => db.users.find((u) => u.id === id)).filter((u): u is NonNullable<typeof u> => !!u))
  },
  async update(id, patch) {
    const u = find(id)
    if (!u) throw new Error('User not found')
    if (patch.username && patch.username !== u.username) {
      const uname = patch.username.trim().toLowerCase()
      if (!/^[a-z0-9._]{3,30}$/.test(uname)) throw new Error('Usernames can only use letters, numbers, underscores and periods.')
      if (getDB().users.some((x) => x.username === uname && x.id !== id)) throw new Error('This username isn’t available. Please try another.')
      patch.username = uname
      const acc = getDB().accounts.find((a) => a.userId === id)
      if (acc) acc.username = uname
    }
    Object.assign(u, patch)
    persist()
    emit('users', 'auth')
    return clone(u)
  },
  async follow(meId, targetId) {
    const me = find(meId)
    const t = find(targetId)
    if (!me || !t || me.following.includes(targetId)) return
    me.following.push(targetId)
    t.followers.push(meId)
    const n: AppNotification = { id: uid('n'), type: 'follow', actorIds: [meId], userId: targetId, createdAt: Date.now(), read: false }
    getDB().notifications.push(n)
    persist()
    emit('users', 'auth', 'notifications')
  },
  async unfollow(meId, targetId) {
    const me = find(meId)
    const t = find(targetId)
    if (!me || !t) return
    me.following = me.following.filter((x) => x !== targetId)
    t.followers = t.followers.filter((x) => x !== meId)
    persist()
    emit('users', 'auth')
  },
  async removeFollower(meId, followerId) {
    return localUsers.unfollow(followerId, meId)
  },
  async suggestions(meId, limit = 5) {
    const db = getDB()
    const me = db.users.find((u) => u.id === meId)
    if (!me) return []
    const out = db.users
      .filter((u) => u.id !== meId && !me.following.includes(u.id))
      .map((u) => ({ u, score: u.followers.filter((f) => me.following.includes(f)).length + (me.followers.includes(u.id) ? 5 : 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.u)
    return clone(out)
  },
  async toggleFavorite(meId, targetId) {
    const me = find(meId)
    if (!me) return
    me.favorites = me.favorites ?? []
    me.favorites = me.favorites.includes(targetId) ? me.favorites.filter((x) => x !== targetId) : [...me.favorites, targetId]
    persist()
    emit('users', 'auth', 'posts')
  },
}
