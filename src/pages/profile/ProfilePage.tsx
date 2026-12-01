import { Lock } from 'lucide-react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { T } from '../../constants/terms'
import { useIsDesktop } from '../../components/create/parts'
import { FollowListModal, FollowListScreen } from '../../components/profile/FollowList'
import { Highlights, ProfileHeader } from '../../components/profile/ProfileHeader'
import { EmptyState, ProfileGrid } from '../../components/profile/ProfileGrid'
import { GridIcon, SaveIcon, TaggedIcon, VibesIcon } from '../../components/ui/Icons'
import { Spinner } from '../../components/ui/Spinner'
import { useQuery } from '../../hooks/useQuery'
import { postService, userService } from '../../services'
import type { Post, User } from '../../services/types'
import { useMe } from '../../store/auth'
import NotFound from '../NotFound'

type GridTab = 'posts' | 'vibes' | 'saved' | 'tagged'
const TABS = ['vibes', 'tagged', 'saved', 'followers', 'following'] as const
type RouteTab = (typeof TABS)[number]

export default function ProfilePage() {
  const { username = '', tab } = useParams()
  const me = useMe()
  const desktop = useIsDesktop()
  const nav = useNavigate()
  const { data: user, loading } = useQuery(() => userService.byUsername(username), [username], ['users'])

  if (tab && !TABS.includes(tab as RouteTab)) return <NotFound />
  if (!user) {
    if (loading) return <div className="flex justify-center py-16"><Spinner /></div>
    return <NotFound />
  }

  const isMe = user.id === me.id
  // Mobile (or a direct load): Stans / Stanning as a page.
  if ((tab === 'followers' || tab === 'following') && !desktop) return <FollowListScreen user={user} kind={tab} />
  if (tab === 'saved' && !isMe) return <Navigate to={`/${user.username}`} replace />

  const gridTab: GridTab = tab === 'vibes' || tab === 'saved' || tab === 'tagged' ? tab : 'posts'
  return (
    <>
      <Profile user={user} isMe={isMe} tab={gridTab} />
      {(tab === 'followers' || tab === 'following') && (
        <FollowListModal user={user} kind={tab} onClose={() => nav(`/${user.username}`, { replace: true })} />
      )}
    </>
  )
}

function Profile({ user, isMe, tab }: { user: User; isMe: boolean; tab: GridTab }) {
  const me = useMe()
  const locked = !!user.isPrivate && !isMe && !me.following.includes(user.id)
  const { data: all } = useQuery(() => postService.byUser(user.id), [user.id], ['posts'])
  const count = all?.length ?? 0

  return (
    <div className="pb-12 md:mx-auto md:max-w-[975px] md:px-5 md:pt-[30px]">
      <ProfileHeader user={user} posts={count} locked={locked} />
      {locked ? (
        <PrivateBlock user={user} />
      ) : (
        <>
          <Highlights user={user} isMe={isMe} />
          <Tabs user={user} isMe={isMe} tab={tab} />
          <TabContent key={tab} user={user} isMe={isMe} tab={tab} all={all} />
        </>
      )}
    </div>
  )
}

function PrivateBlock({ user }: { user: User }) {
  return (
    <div className="mt-4 border-t border-sep md:mt-0">
      <div className="mx-auto flex max-w-[350px] flex-col items-center px-6 py-10 text-center md:py-[60px]">
        <span className="flex h-[62px] w-[62px] items-center justify-center rounded-full border-2 border-fg">
          <Lock size={28} strokeWidth={1.5} />
        </span>
        <h2 className="mt-5 text-sm font-semibold md:text-base">This account is private</h2>
        <p className="mt-1 text-sm text-fg-2">
          {T.follow} {user.username} to see their photos and videos.
        </p>
      </div>
    </div>
  )
}

function Tabs({ user, isMe, tab }: { user: User; isMe: boolean; tab: GridTab }) {
  const base = `/${user.username}`
  const items: { key: GridTab; label: string; to: string; icon: (s: number) => React.ReactNode }[] = [
    { key: 'posts', label: 'POSTS', to: base, icon: (s) => <GridIcon size={s} /> },
    { key: 'vibes', label: T.reels.toUpperCase(), to: `${base}/vibes`, icon: (s) => <VibesIcon size={s} /> },
    ...(isMe ? [{ key: 'saved' as const, label: 'SAVED', to: `${base}/saved`, icon: (s: number) => <SaveIcon size={s} /> }] : []),
    { key: 'tagged', label: 'TAGGED', to: `${base}/tagged`, icon: (s) => <TaggedIcon size={s} /> },
  ]
  return (
    <div role="tablist" className="flex border-t border-sep md:justify-center md:gap-[60px]">
      {items.map((it) => {
        const on = it.key === tab
        return (
          <Link
            key={it.key}
            to={it.to}
            replace
            role="tab"
            aria-selected={on}
            aria-label={it.label}
            className={`flex h-11 flex-1 items-center justify-center gap-1.5 border-b md:h-[52px] md:flex-none md:-mt-px md:border-t md:border-b-0 ${
              on ? 'border-fg text-fg' : 'border-transparent text-fg-2'
            }`}
          >
            <span className="md:hidden">{it.icon(24)}</span>
            <span className="hidden md:inline">{it.icon(12)}</span>
            <span className="hidden text-xs font-semibold tracking-[1px] md:inline">{it.label}</span>
          </Link>
        )
      })}
    </div>
  )
}

function TabContent({ user, isMe, tab, all }: { user: User; isMe: boolean; tab: GridTab; all?: Post[] }) {
  const { data: other, loading } = useQuery(
    () =>
      tab === 'saved' ? postService.saved(user.id) : tab === 'tagged' ? postService.tagged(user.id) : tab === 'vibes' ? postService.byUser(user.id, 'reel') : Promise.resolve(null),
    [user.id, tab],
    ['posts'],
  )
  const posts = tab === 'posts' ? all : other ?? undefined
  if (!posts || (loading && tab !== 'posts' && !other))
    return (
      <div className="flex justify-center py-10">
        <Spinner size={28} />
      </div>
    )
  return (
    <>
      {tab === 'saved' && posts.length > 0 && <p className="px-4 py-3 text-xs text-fg-2 md:px-0">Only you can see what you've saved</p>}
      {posts.length ? <ProfileGrid posts={posts} vibes={tab === 'vibes'} /> : <EmptyState tab={tab} isMe={isMe} />}
    </>
  )
}
