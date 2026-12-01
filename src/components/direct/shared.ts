import { useSyncExternalStore } from 'react'
import { useQuery } from '../../hooks/useQuery'
import { messageService, userService } from '../../services'
import type { ID, Message, Thread, User } from '../../services/types'

const mq = typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)') : null

/** true at the `md` breakpoint and up; re-renders on change. */
export function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      mq?.addEventListener('change', cb)
      return () => mq?.removeEventListener('change', cb)
    },
    () => mq?.matches ?? true,
  )
}

export interface InboxRow {
  thread: Thread
  other: User | undefined
  last: Message | undefined
  unread: boolean
}

/** Threads with their other participant and last message, live on 'messages' / 'users'. */
export function useInbox(meId: ID) {
  return useQuery(
    async (): Promise<InboxRow[]> => {
      const threads = await messageService.threads(meId)
      const otherIds = threads.map((t) => t.participantIds.find((p) => p !== meId) ?? meId)
      const [users, lasts] = await Promise.all([
        userService.many([...new Set(otherIds)]),
        Promise.all(threads.map((t) => messageService.messages(t.id).then((m) => m.at(-1)))),
      ])
      return threads.map((thread, i) => {
        const last = lasts[i]
        return {
          thread,
          other: users.find((u) => u.id === otherIds[i]),
          last,
          unread: !!last && last.senderId !== meId && thread.seen[meId] !== last.id,
        }
      })
    },
    [meId],
    ['messages', 'users'],
  )
}

/** Last-message subtitle like the reference inbox. */
export function previewOf(m: Message | undefined, meId: ID, otherId?: ID): string {
  if (!m) return ''
  const mine = m.senderId === meId
  if (mine && otherId && m.likes?.includes(otherId)) return 'Liked a message'
  if (m.heart) return mine ? 'You sent a ❤️' : 'Sent a ❤️'
  if (m.image) return mine ? 'You sent a photo' : 'Sent a photo'
  if (m.postId) return mine ? 'You sent a post' : 'Sent a post'
  return mine ? `You: ${m.text ?? ''}` : (m.text ?? '')
}

/** "Today 3:45 PM", "Mon 3:45 PM", "Nov 12, 3:45 PM". */
export function stamp(ts: number, now = Date.now()): string {
  const d = new Date(ts)
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const today = new Date(now)
  if (d.toDateString() === today.toDateString()) return `Today ${time}`
  if (now - ts < 6 * 86_400_000) return `${d.toLocaleDateString('en-US', { weekday: 'short' })} ${time}`
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }) })}, ${time}`
}
