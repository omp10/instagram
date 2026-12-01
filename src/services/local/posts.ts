import { emit } from '../../lib/bus'
import type { Post, PostService } from '../types'
import { clone, delay, getDB, persist, uid } from './db'

const find = (id: string) => getDB().posts.find((p) => p.id === id)
const byNew = (a: Post, b: Post) => b.createdAt - a.createdAt

function notify(type: 'like', actorId: string, post: Post) {
  if (actorId === post.authorId) return
  const db = getDB()
  db.notifications.push({ id: uid('n'), type, actorIds: [actorId], userId: post.authorId, postId: post.id, createdAt: Date.now(), read: false })
}

export const localPosts: PostService = {
  async feed(meId, { cursor = 0, limit = 6, mode = 'following' }) {
    await delay(cursor ? 450 : 150)
    const db = getDB()
    const me = db.users.find((u) => u.id === meId)
    const pool = mode === 'favorites' ? (me?.favorites ?? []) : [...(me?.following ?? []), meId]
    const all = db.posts.filter((p) => pool.includes(p.authorId)).sort(byNew)
    const page = all.slice(cursor, cursor + limit)
    return { posts: clone(page), next: cursor + limit < all.length ? cursor + limit : undefined }
  },
  async get(id) {
    const p = find(id)
    return p ? clone(p) : null
  },
  async byUser(userId, kind) {
    return clone(getDB().posts.filter((p) => p.authorId === userId && (!kind || p.kind === kind)).sort(byNew))
  },
  async tagged(userId) {
    return clone(getDB().posts.filter((p) => p.media.some((m) => m.tags?.some((t) => t.userId === userId))).sort(byNew))
  },
  async saved(userId) {
    return clone(getDB().posts.filter((p) => p.saves.includes(userId)).sort(byNew))
  },
  async explore(meId, cursor = 0) {
    await delay(cursor ? 400 : 100)
    const db = getDB()
    // Deterministic shuffle so explore looks varied but stable.
    const all = db.posts
      .filter((p) => p.authorId !== meId)
      .map((p, i) => ({ p, k: (i * 2654435761) % 1000 }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.p)
    // Repeat the pool so explore can scroll "forever".
    const page = Array.from({ length: 15 }, (_, i) => all[(cursor + i) % all.length])
    return { posts: clone(page), next: cursor + 15 < all.length * 3 ? cursor + 15 : undefined }
  },
  async reels() {
    await delay(100)
    return clone(getDB().posts.filter((p) => p.kind === 'reel').sort(byNew))
  },
  async byTag(tag) {
    const t = tag.replace(/^#/, '').toLowerCase()
    return clone(getDB().posts.filter((p) => p.caption.toLowerCase().includes(`#${t}`)).sort(byNew))
  },
  async create(input) {
    await delay(700)
    const post: Post = { ...input, id: uid('p'), likes: [], saves: [], commentCount: 0, createdAt: Date.now() }
    getDB().posts.push(post)
    persist()
    emit('posts')
    return clone(post)
  },
  async remove(id) {
    const db = getDB()
    db.posts = db.posts.filter((p) => p.id !== id)
    db.comments = db.comments.filter((c) => c.postId !== id)
    persist()
    emit('posts', 'comments')
  },
  async update(id, patch) {
    const p = find(id)
    if (!p) throw new Error('Post not found')
    Object.assign(p, patch)
    persist()
    emit('posts')
    return clone(p)
  },
  async toggleLike(id, userId) {
    const p = find(id)
    if (!p) throw new Error('Post not found')
    if (p.likes.includes(userId)) p.likes = p.likes.filter((x) => x !== userId)
    else {
      p.likes.push(userId)
      notify('like', userId, p)
    }
    persist()
    emit('posts', 'notifications')
    return clone(p)
  },
  async toggleSave(id, userId) {
    const p = find(id)
    if (!p) throw new Error('Post not found')
    p.saves = p.saves.includes(userId) ? p.saves.filter((x) => x !== userId) : [...p.saves, userId]
    persist()
    emit('posts')
    return clone(p)
  },
}
