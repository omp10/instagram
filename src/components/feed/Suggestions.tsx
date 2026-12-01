import { X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BRAND } from '../../constants/brand'
import { T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { userService } from '../../services'
import type { User } from '../../services/types'
import { useMe } from '../../store/auth'
import { Avatar } from '../ui/Avatar'
import { FollowButton } from '../ui/Buttons'
import { Verified } from '../ui/Verified'

function mutualLine(u: User, meFollowing: string[], all: User[], meId = '') {
  const mutual = u.followers.filter((f) => meFollowing.includes(f))
  if (!mutual.length) return u.following.includes(meId) ? T.followsYou : 'Suggested for you'
  const first = all.find((x) => x.id === mutual[0])?.username
  return mutual.length > 1 ? `${T.followedBy} ${first} + ${mutual.length - 1} more` : `${T.followedBy} ${first}`
}

/** In-feed horizontal "Suggested for you" cards. */
export function SuggestionsCard() {
  const me = useMe()
  const { data: list = [] } = useQuery(() => userService.suggestions(me.id, 10), [me.id])
  const { data: all = [] } = useQuery(() => userService.all(), [])
  const [hidden, setHidden] = useState<string[]>([])
  const shown = list.filter((u) => !hidden.includes(u.id))
  if (!shown.length) return null
  return (
    <section className="mb-4 border-y border-sep py-3 md:mb-5 md:rounded-lg md:border md:border-sep">
      <div className="flex items-center justify-between px-4 pb-3">
        <span className="text-sm font-semibold">{T.suggested}</span>
        <Link to="/explore/people" className="text-sm font-semibold text-primary hover:text-link">See all</Link>
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4">
        {shown.map((u) => (
          <div key={u.id} className="relative flex w-[156px] shrink-0 flex-col items-center rounded-lg border border-sep px-3 pt-4 pb-3">
            <button aria-label="Dismiss" onClick={() => setHidden((h) => [...h, u.id])} className="absolute top-2 right-2 text-fg-2">
              <X size={16} />
            </button>
            <Link to={`/${u.username}`}><Avatar src={u.avatar} size={77} /></Link>
            <Link to={`/${u.username}`} className="mt-3 flex max-w-full items-center gap-1 text-sm font-semibold">
              <span className="truncate">{u.username}</span>
              {u.verified && <Verified />}
            </Link>
            <span className="mb-3 line-clamp-2 h-8 text-center text-xs leading-4 text-fg-2">{mutualLine(u, me.following, all, me.id)}</span>
            <FollowButton user={u} className="w-full" />
          </div>
        ))}
      </div>
    </section>
  )
}

/** Desktop right column: current account + 5 suggestions + footer. */
export function RightRail() {
  const me = useMe()
  const { data: list = [] } = useQuery(() => userService.suggestions(me.id, 5), [me.id])
  const { data: all = [] } = useQuery(() => userService.all(), [])
  return (
    <aside className="hidden w-[383px] shrink-0 pt-9 pl-16 xl:block">
      <div className="flex items-center gap-3 px-4">
        <Link to={`/${me.username}`}><Avatar src={me.avatar} size={44} /></Link>
        <div className="min-w-0 flex-1 leading-[18px]">
          <Link to={`/${me.username}`} className="block truncate text-sm font-semibold">{me.username}</Link>
          <div className="truncate text-sm text-fg-2">{me.fullName}</div>
        </div>
        <Link to="/accounts/login?switch=1" className="text-xs font-semibold text-primary hover:text-link">Switch</Link>
      </div>
      <div className="mt-6 mb-2 flex items-center justify-between px-4">
        <span className="text-sm font-semibold text-fg-2">{T.suggested}</span>
        <Link to="/explore/people" className="text-xs font-semibold hover:text-fg-2">See All</Link>
      </div>
      {list.map((u) => (
        <div key={u.id} className="flex items-center gap-3 px-4 py-2">
          <Link to={`/${u.username}`}><Avatar src={u.avatar} size={44} /></Link>
          <div className="min-w-0 flex-1 leading-4">
            <Link to={`/${u.username}`} className="flex items-center gap-1 text-sm font-semibold">
              <span className="truncate">{u.username}</span>
              {u.verified && <Verified />}
            </Link>
            <div className="truncate text-xs text-fg-2">{mutualLine(u, me.following, all, me.id)}</div>
          </div>
          <FollowButton user={u} variant="link" />
        </div>
      ))}
      <footer className="mt-6 px-4 text-xs leading-4 text-fg-3">
        <p className="mb-4">
          {['About', 'Help', 'Press', 'API', 'Jobs', 'Privacy', 'Terms', 'Locations', 'Language'].map((l, i) => (
            <span key={l}>
              {i > 0 && ' · '}
              <a className="hover:underline">{l}</a>
            </span>
          ))}
        </p>
        <p className="uppercase">© {new Date().getFullYear()} {BRAND.name}</p>
      </footer>
    </aside>
  )
}
