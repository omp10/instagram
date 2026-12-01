import { emit } from '../../lib/bus'
import type { Message, MessageService, Thread } from '../types'
import { clone, delay, getDB, persist, uid } from './db'

const typingSubs = new Map<string, Set<(u: string | null) => void>>()
const setTyping = (threadId: string, userId: string | null) => typingSubs.get(threadId)?.forEach((cb) => cb(userId))

const replies = [
  'Haha yes 😂', 'Omg same', 'That’s amazing!!', 'Wait really?', 'Sounds good 👍', 'Let’s do it',
  'I’m so in', 'Love that ❤️', 'Send pics!', 'No way 😮', 'Hahaha stop', 'Totally agree', 'Okay okay 🙌',
]
const photoReplies = ['Wow where is that?', 'Gorgeous 😍', 'Okay now I’m jealous', 'Such a good shot']

function scheduleFakeReply(t: Thread, meId: string, sent: Message) {
  const other = t.participantIds.find((p) => p !== meId)
  if (!other) return
  // other person "sees" it, starts typing, then replies
  setTimeout(() => {
    const db = getDB()
    const th = db.threads.find((x) => x.id === t.id)
    if (!th) return
    th.seen[other] = sent.id
    persist()
    emit('messages')
    setTyping(t.id, other)
  }, 1200)
  setTimeout(() => {
    setTyping(t.id, null)
    const db = getDB()
    const th = db.threads.find((x) => x.id === t.id)
    if (!th) return
    const pool = sent.image ? photoReplies : replies
    const m: Message = { id: uid('m'), threadId: t.id, senderId: other, text: pool[Math.floor(Math.random() * pool.length)], createdAt: Date.now() }
    db.messages.push(m)
    th.updatedAt = m.createdAt
    persist()
    emit('messages')
  }, 3400 + Math.random() * 1500)
}

export const localMessages: MessageService = {
  async threads(meId) {
    const db = getDB()
    return clone(db.threads.filter((t) => t.participantIds.includes(meId)).sort((a, b) => b.updatedAt - a.updatedAt))
  },
  async thread(id) {
    const t = getDB().threads.find((x) => x.id === id)
    return t ? clone(t) : null
  },
  async findOrCreate(meId, otherId) {
    const db = getDB()
    let t = db.threads.find((x) => x.participantIds.length === 2 && x.participantIds.includes(meId) && x.participantIds.includes(otherId))
    if (!t) {
      t = { id: uid('t'), participantIds: [meId, otherId], seen: {}, updatedAt: Date.now() }
      db.threads.push(t)
      persist()
      emit('messages')
    }
    return clone(t)
  },
  async messages(threadId) {
    await delay(60)
    return clone(getDB().messages.filter((m) => m.threadId === threadId).sort((a, b) => a.createdAt - b.createdAt))
  },
  async send(input) {
    const db = getDB()
    const m: Message = { ...input, id: uid('m'), createdAt: Date.now() }
    db.messages.push(m)
    const t = db.threads.find((x) => x.id === input.threadId)
    if (t) {
      t.updatedAt = m.createdAt
      t.seen[input.senderId] = m.id
      scheduleFakeReply(t, input.senderId, m)
    }
    persist()
    emit('messages')
    return clone(m)
  },
  async markSeen(threadId, meId) {
    const db = getDB()
    const t = db.threads.find((x) => x.id === threadId)
    const last = db.messages.filter((m) => m.threadId === threadId).sort((a, b) => a.createdAt - b.createdAt).at(-1)
    if (t && last && t.seen[meId] !== last.id) {
      t.seen[meId] = last.id
      persist()
      emit('messages')
    }
  },
  async unreadCount(meId) {
    const db = getDB()
    return db.threads.filter((t) => {
      if (!t.participantIds.includes(meId)) return false
      const last = db.messages.filter((m) => m.threadId === t.id).sort((a, b) => a.createdAt - b.createdAt).at(-1)
      return last && last.senderId !== meId && t.seen[meId] !== last.id
    }).length
  },
  async toggleMessageLike(messageId, userId) {
    const m = getDB().messages.find((x) => x.id === messageId)
    if (!m) return
    m.likes = m.likes?.includes(userId) ? m.likes.filter((x) => x !== userId) : [...(m.likes ?? []), userId]
    persist()
    emit('messages')
  },
  onTyping(threadId, cb) {
    if (!typingSubs.has(threadId)) typingSubs.set(threadId, new Set())
    typingSubs.get(threadId)!.add(cb)
    return () => typingSubs.get(threadId)?.delete(cb)
  },
}
