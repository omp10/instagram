import { emit } from '../../lib/bus'
import type { Comment, CommentService } from '../types'
import { clone, delay, getDB, persist, uid } from './db'

export const localComments: CommentService = {
  async list(postId) {
    await delay(120)
    return clone(getDB().comments.filter((c) => c.postId === postId).sort((a, b) => a.createdAt - b.createdAt))
  },
  async add({ postId, authorId, text, parentId }) {
    const db = getDB()
    const c: Comment = { id: uid('c'), postId, authorId, text, parentId, likes: [], createdAt: Date.now() }
    db.comments.push(c)
    const p = db.posts.find((x) => x.id === postId)
    if (p) {
      p.commentCount++
      if (p.authorId !== authorId)
        db.notifications.push({ id: uid('n'), type: 'comment', actorIds: [authorId], userId: p.authorId, postId, text, createdAt: Date.now(), read: false })
    }
    persist()
    emit('comments', 'posts', 'notifications')
    return clone(c)
  },
  async remove(id) {
    const db = getDB()
    const c = db.comments.find((x) => x.id === id)
    if (!c) return
    const removed = db.comments.filter((x) => x.id === id || x.parentId === id)
    db.comments = db.comments.filter((x) => !removed.includes(x))
    const p = db.posts.find((x) => x.id === c.postId)
    if (p) p.commentCount = Math.max(0, p.commentCount - removed.length)
    persist()
    emit('comments', 'posts')
  },
  async toggleLike(id, userId) {
    const c = getDB().comments.find((x) => x.id === id)
    if (!c) throw new Error('Comment not found')
    c.likes = c.likes.includes(userId) ? c.likes.filter((x) => x !== userId) : [...c.likes, userId]
    persist()
    emit('comments')
    return clone(c)
  },
}
