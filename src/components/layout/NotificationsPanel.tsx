import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { notificationService, postService, userService } from '../../services'
import type { AppNotification, Post, User } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'
import { ago, bucket } from '../../lib/time'
import { Avatar } from '../ui/Avatar'
import { FollowButton } from '../ui/Buttons'
import { HeartIcon } from '../ui/Icons'
import { Img } from '../ui/Media'
import { Spinner } from '../ui/Spinner'

export function NotificationsPanel() {
  return (
    <div className="flex h-full flex-col">
      <h2 className="px-6 pt-6 pb-3 text-2xl font-bold">Notifications</h2>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <NotificationList />
      </div>
    </div>
  )
}

/** Grouped Today / This week / This month / Earlier. Marks all read on view. */
export function NotificationList() {
  const me = useMe()
  const setPanel = useUI((s) => s.setPanel)
  const { data: list, loading } = useQuery(() => notificationService.list(me.id), [me.id], ['notifications'])
  const { data: users = [] } = useQuery(() => userService.all(), [], ['users'])
  const { data: posts = [] } = useQuery(
    async () => (await Promise.all([...new Set((list ?? []).map((n) => n.postId).filter(Boolean))].map((id) => postService.get(id!)))).filter(Boolean) as Post[],
    [list?.length],
  )
  useEffect(() => {
    if (!list) return
    const t = setTimeout(() => notificationService.markAllRead(me.id), 1500)
    return () => clearTimeout(t)
  }, [list, me.id])

  if (loading && !list) return <div className="flex justify-center py-8"><Spinner size={24} /></div>
  if (!list?.length)
    return (
      <div className="flex flex-col items-center px-8 py-16 text-center">
        <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-fg"><HeartIcon size={32} /></span>
        <div className="text-sm">Activity on your posts</div>
        <div className="mt-2 text-sm text-fg-2">When someone {T.likeAction} or comments on one of your posts, you'll see it here.</div>
      </div>
    )
  const groups = new Map<string, AppNotification[]>()
  list.forEach((n) => {
    const b = bucket(n.createdAt)
    groups.set(b, [...(groups.get(b) ?? []), n])
  })
  const byId = (id: string) => users.find((u) => u.id === id)
  return (
    <div className="pb-6" onClick={(e) => (e.target as HTMLElement).closest('a') && setPanel(null)}>
      {[...groups].map(([title, items], gi) => (
        <section key={title} className={gi ? 'border-t border-sep' : ''}>
          <h3 className="px-6 pt-4 pb-2 text-base font-bold">{title}</h3>
          {items.map((n) => (
            <Row key={n.id} n={n} actors={n.actorIds.map(byId).filter(Boolean) as User[]} post={posts.find((p) => p.id === n.postId)} />
          ))}
        </section>
      ))}
    </div>
  )
}

function Row({ n, actors, post }: { n: AppNotification; actors: User[]; post?: Post }) {
  if (!actors.length) return null
  const [a, b] = actors
  const others = actors.length - 2
  const names = (
    <>
      <Link to={`/${a.username}`} className="font-semibold">{a.username}</Link>
      {b && (
        <>
          {others > 0 ? ', ' : ' and '}
          <Link to={`/${b.username}`} className="font-semibold">{b.username}</Link>
        </>
      )}
      {others > 0 && <> and <span className="font-semibold">{others} others</span></>}
    </>
  )
  const text = {
    like: ` ${T.likeAction} your post.`,
    comment: ` commented: ${n.text ?? ''}`,
    follow: ` ${T.followAction}`,
    mention: ` mentioned you in a comment: ${n.text ?? ''}`,
    comment_like: ` ${T.likeAction} your comment: ${n.text ?? ''}`,
    follow_request: ' requested to stan you.',
    story_like: ` ${T.likeAction} your story.`,
  }[n.type]
  return (
    <div className={`flex items-center gap-3 px-6 py-2 ${n.read ? '' : 'bg-primary/5'}`}>
      {actors.length > 1 ? (
        <span className="relative h-11 w-11 shrink-0">
          <Avatar src={b.avatar} size={32} className="absolute top-0 right-0" />
          <span className="absolute bottom-0 left-0 rounded-full border-2 border-bg"><Avatar src={a.avatar} size={32} /></span>
        </span>
      ) : (
        <Link to={`/${a.username}`}><Avatar src={a.avatar} size={44} /></Link>
      )}
      <div className="min-w-0 flex-1 text-sm leading-[18px]">
        {names}
        {text} <span className="text-fg-2">{ago(n.createdAt)}</span>
      </div>
      {n.type === 'follow' ? (
        <FollowButton user={a} className="h-8 !px-4" />
      ) : post ? (
        <Link to={`/p/${post.id}`} className="shrink-0">
          <Img src={post.media[0].type === 'video' ? post.media[0].poster ?? '/demo/thumbs/p1.jpg' : post.media[0].src} className="h-11 w-11 rounded object-cover" />
        </Link>
      ) : null}
    </div>
  )
}
