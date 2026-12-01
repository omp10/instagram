import { messageService, notificationService } from '../services'
import { useAuth } from '../store/auth'
import { useQuery } from './useQuery'

/** Unread counts for the heart (notifications) and paper-plane (messages) badges. */
export function useBadges() {
  const me = useAuth((s) => s.me)
  const { data: notifs = 0 } = useQuery(() => (me ? notificationService.unreadCount(me.id) : Promise.resolve(0)), [me?.id], ['notifications'])
  const { data: messages = 0 } = useQuery(() => (me ? messageService.unreadCount(me.id) : Promise.resolve(0)), [me?.id], ['messages'])
  return { notifs, messages }
}
