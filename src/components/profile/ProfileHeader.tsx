import { ChevronDown, Link as LinkIcon, Lock, Plus, Settings } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { fmt, T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { messageService, storyService, userService } from '../../services'
import type { Story, User } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'
import { isDesktop } from '../post/actions'
import { Avatar } from '../ui/Avatar'
import { Button, FollowButton } from '../ui/Buttons'
import { MenuIcon, MoreIcon } from '../ui/Icons'
import { Img } from '../ui/Media'
import { ActionMenu } from '../ui/Modal'
import { Verified } from '../ui/Verified'
import { TopBar } from '../layout/MobileNav'

function ringFor(story: Story | null | undefined, meId: string) {
  if (!story) return 'none' as const
  return story.items.some((i) => !i.viewers.includes(meId)) ? ('unseen' as const) : ('seen' as const)
}

function StoryAvatar({ user, story, size }: { user: User; story?: Story | null; size: number }) {
  const me = useMe()
  const ring = ringFor(story, me.id)
  const av = <Avatar src={user.avatar} size={size} ring={ring} alt={`${user.username}'s profile picture`} />
  if (ring === 'none') return av
  return (
    <Link to={`/stories/${user.username}`} aria-label={`Open ${user.username}'s story`}>
      {av}
    </Link>
  )
}

function useCountLink(user: User) {
  const nav = useNavigate()
  const location = useLocation()
  return (kind: 'followers' | 'following') => (e: React.MouseEvent) => {
    e.preventDefault()
    nav(`/${user.username}/${kind}`, isDesktop() ? { state: { background: location } } : undefined)
  }
}

function Counts({ user, posts, locked, mobile }: { user: User; posts: number; locked: boolean; mobile?: boolean }) {
  const open = useCountLink(user)
  const items = [
    { n: posts, label: posts === 1 ? 'post' : 'posts', kind: null },
    { n: user.followers.length, label: T.followers, kind: 'followers' as const },
    { n: user.following.length, label: T.following.toLowerCase(), kind: 'following' as const },
  ]
  return (
    <ul className={mobile ? 'grid flex-1 grid-cols-3 text-center' : 'flex gap-10 text-base'}>
      {items.map((it) => {
        const inner = mobile ? (
          <>
            <span className="block text-base leading-5 font-semibold">{fmt(it.n)}</span>
            <span className="block text-sm leading-[18px] text-fg">{it.label}</span>
          </>
        ) : (
          <>
            <span className="font-semibold">{fmt(it.n)}</span> <span className="text-fg-2">{it.label}</span>
          </>
        )
        return (
          <li key={it.label}>
            {it.kind && !locked ? (
              <a href={`/${user.username}/${it.kind}`} onClick={open(it.kind)} className="block">
                {inner}
              </a>
            ) : (
              <span className="block">{inner}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Bio({ user }: { user: User }) {
  const host = user.website?.replace(/^https?:\/\//, '').replace(/\/$/, '')
  return (
    <div className="text-sm leading-[18px]">
      {user.fullName && <div className="font-semibold">{user.fullName}</div>}
      {user.category && <div className="text-fg-2">{user.category}</div>}
      {user.pronouns && <div className="text-fg-2">{user.pronouns}</div>}
      {user.bio && <div className="whitespace-pre-line">{user.bio}</div>}
      {user.website && (
        <a href={/^https?:\/\//.test(user.website) ? user.website : `https://${user.website}`} target="_blank" rel="noreferrer" className="mt-0.5 flex items-center gap-1 font-semibold text-link hover:underline">
          <LinkIcon size={12} strokeWidth={2.5} className="-rotate-45" />
          {host}
        </a>
      )}
    </div>
  )
}

function FollowedBy({ user }: { user: User }) {
  const me = useMe()
  const mutual = user.followers.filter((id) => id !== me.id && me.following.includes(id))
  const { data } = useQuery(() => userService.many(mutual.slice(0, 2)), [mutual.slice(0, 2).join(',')])
  if (!mutual.length || !data?.length) return null
  const more = mutual.length - data.length
  return (
    <div className="mt-3 flex items-center gap-2 text-xs text-fg-2">
      <span className="flex -space-x-1.5">
        {data.map((u) => (
          <span key={u.id} className="rounded-full ring-2 ring-bg">
            <Avatar src={u.avatar} size={20} />
          </span>
        ))}
      </span>
      <span>
        {T.followedBy}{' '}
        {data.map((u, i) => (
          <span key={u.id}>
            {i > 0 && (i === data.length - 1 && !more ? ' and ' : ', ')}
            <Link to={`/${u.username}`} className="font-semibold text-fg">{u.username}</Link>
          </span>
        ))}
        {more > 0 && <> + {fmt(more)} more</>}
      </span>
    </div>
  )
}

function Suggestions({ user }: { user: User }) {
  const me = useMe()
  const { data } = useQuery(() => userService.suggestions(me.id, 12), [me.id])
  const list = (data ?? []).filter((u) => u.id !== user.id)
  if (!list.length) return null
  return (
    <div className="mt-4 mb-2 md:mb-6">
      <div className="mb-3 flex items-center justify-between px-4 md:px-0">
        <span className="text-sm font-semibold text-fg-2">{T.suggested}</span>
        <Link to="/explore/people" className="text-sm font-semibold text-primary hover:text-link">See all</Link>
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 no-scrollbar md:px-0">
        {list.map((u) => (
          <div key={u.id} className="flex w-[148px] shrink-0 flex-col items-center gap-1 rounded-lg border border-line px-3 py-4 text-center">
            <Link to={`/${u.username}`} className="flex flex-col items-center gap-2">
              <Avatar src={u.avatar} size={54} />
              <span className="flex max-w-[120px] items-center gap-1 text-sm font-semibold">
                <span className="truncate">{u.username}</span>
                {u.verified && <Verified />}
              </span>
            </Link>
            <span className="mb-2 w-full truncate text-xs text-fg-2">{u.fullName}</span>
            <FollowButton user={u} className="w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

function Actions({ user, isMe, showSugg, setShowSugg, mobile }: { user: User; isMe: boolean; showSugg: boolean; setShowSugg: (v: boolean) => void; mobile?: boolean }) {
  const me = useMe()
  const nav = useNavigate()
  const showToast = useUI((s) => s.showToast)
  const [menu, setMenu] = useState(false)
  const grow = mobile ? 'flex-1' : ''
  if (isMe)
    return (
      <div className={`flex gap-2 ${mobile ? 'w-full' : ''}`}>
        <Link to="/accounts/edit" className={`inline-flex h-8 items-center justify-center rounded-lg bg-btn px-4 text-sm font-semibold hover:bg-btn-hover ${grow}`}>
          Edit profile
        </Link>
        <Button variant="secondary" className={grow} onClick={() => showToast('Your archive is empty.')}>
          View archive
        </Button>
      </div>
    )
  const message = async () => {
    const t = await messageService.findOrCreate(me.id, user.id)
    nav(`/direct/t/${t.id}`)
  }
  return (
    <div className={`flex items-center gap-2 ${mobile ? 'w-full' : ''}`}>
      <FollowButton user={user} className={grow} />
      <Button variant="secondary" onClick={message} className={grow}>
        Message
      </Button>
      <Button variant="secondary" aria-label="Similar accounts" onClick={() => setShowSugg(!showSugg)} className="!px-2">
        <ChevronDown size={16} strokeWidth={2.5} className={`transition-transform ${showSugg ? 'rotate-180' : ''}`} />
      </Button>
      {!mobile && (
        <button aria-label="Options" className="p-2" onClick={() => setMenu(true)}>
          <MoreIcon />
        </button>
      )}
      <ProfileMenu user={user} open={menu} onClose={() => setMenu(false)} />
    </div>
  )
}

export function ProfileMenu({ user, open, onClose }: { user: User; open: boolean; onClose: () => void }) {
  const showToast = useUI((s) => s.showToast)
  return (
    <ActionMenu
      open={open}
      onClose={onClose}
      items={[
        { label: 'Block', danger: true, onClick: () => showToast(`Blocking isn't available in this demo.`) },
        { label: 'Report', danger: true, onClick: () => showToast('Thanks for letting us know.') },
        {
          label: 'Copy profile URL',
          onClick: () => {
            void navigator.clipboard?.writeText(`${location.origin}/${user.username}`)
            showToast('Link copied to clipboard.')
          },
        },
      ]}
    />
  )
}

export function ProfileHeader({ user, posts, locked }: { user: User; posts: number; locked: boolean }) {
  const me = useMe()
  const isMe = me.id === user.id
  const [showSugg, setShowSugg] = useState(false)
  const [menu, setMenu] = useState(false)
  const { data: story } = useQuery(() => storyService.byUser(user.id), [user.id], ['stories'])

  return (
    <>
      {/* Mobile */}
      <TopBar
        back={!isMe}
        title={
          <span className="inline-flex items-center gap-1">
            {user.isPrivate && <Lock size={14} strokeWidth={2.5} />}
            {user.username}
            {user.verified && <Verified size={14} />}
          </span>
        }
        right={
          isMe ? (
            <Link to="/accounts/settings" aria-label="Settings and activity" className="p-2">
              <MenuIcon />
            </Link>
          ) : (
            <button aria-label="Options" className="p-2" onClick={() => setMenu(true)}>
              <MoreIcon />
            </button>
          )
        }
      />
      <ProfileMenu user={user} open={menu} onClose={() => setMenu(false)} />
      <section className="px-4 pt-4 md:hidden">
        <div className="flex items-center gap-6">
          <StoryAvatar user={user} story={story} size={80} />
          <Counts user={user} posts={posts} locked={locked} mobile />
        </div>
        <div className="mt-3">
          <Bio user={user} />
          {!isMe && <FollowedBy user={user} />}
        </div>
        <div className="mt-4">
          <Actions user={user} isMe={isMe} showSugg={showSugg} setShowSugg={setShowSugg} mobile />
        </div>
      </section>
      {showSugg && (
        <div className="md:hidden">
          <Suggestions user={user} />
        </div>
      )}

      {/* Desktop */}
      <header className="mb-11 hidden md:flex">
        <div className="mr-7 flex shrink-0 basis-[30%] justify-center">
          <StoryAvatar user={user} story={story} size={150} />
        </div>
        <section className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <h2 className="flex items-center gap-1.5 text-xl leading-[25px]">
              {user.username}
              {user.verified && <Verified size={18} />}
            </h2>
            <div className="flex items-center gap-2">
              <Actions user={user} isMe={isMe} showSugg={showSugg} setShowSugg={setShowSugg} />
              {isMe && (
                <Link to="/accounts/settings" aria-label="Options" className="p-2">
                  <Settings size={24} />
                </Link>
              )}
            </div>
          </div>
          <div className="mt-5 mb-5">
            <Counts user={user} posts={posts} locked={locked} />
          </div>
          <Bio user={user} />
          {!isMe && <FollowedBy user={user} />}
        </section>
      </header>
      {showSugg && (
        <div className="hidden md:block">
          <Suggestions user={user} />
        </div>
      )}
    </>
  )
}

/** Story highlights row. */
export function Highlights({ user, isMe }: { user: User; isMe: boolean }) {
  const { data } = useQuery(() => storyService.highlights(user.id), [user.id], ['stories'])
  const list = data ?? []
  if (!list.length && !isMe) return null
  const circle = 'flex h-16 w-16 items-center justify-center rounded-full border border-line p-[3px] md:h-[87px] md:w-[87px]'
  return (
    <div className="flex gap-4 overflow-x-auto px-4 pt-6 pb-3 no-scrollbar md:mb-11 md:gap-12 md:px-11 md:pt-0 md:pb-0">
      {list.map((h) => (
        <Link key={h.id} to={`/stories/highlights/${h.id}`} className="flex w-16 shrink-0 flex-col items-center gap-1.5 md:w-[87px] md:gap-3">
          <span className={circle}>
            <span className="block h-full w-full overflow-hidden rounded-full bg-skeleton">
              <Img src={h.cover} alt="" className="h-full w-full object-cover" />
            </span>
          </span>
          <span className="w-full truncate text-center text-xs font-semibold">{h.title}</span>
        </Link>
      ))}
      {isMe && (
        <Link to="/stories/create" className="flex w-16 shrink-0 flex-col items-center gap-1.5 md:w-[87px] md:gap-3">
          <span className={circle}>
            <span className="flex h-full w-full items-center justify-center rounded-full bg-surface text-fg-3">
              <Plus size={36} strokeWidth={1.2} className="md:h-11 md:w-11" />
            </span>
          </span>
          <span className="text-xs font-semibold">New</span>
        </Link>
      )}
    </div>
  )
}
