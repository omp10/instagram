import { Hash, MapPin, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { T, fmt } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { searchService, userService } from '../../services'
import type { RecentSearch, User } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'
import { Avatar } from '../ui/Avatar'
import { Spinner } from '../ui/Spinner'
import { Verified } from '../ui/Verified'

/** Desktop slide-out search panel. */
export function SearchPanel() {
  const [q, setQ] = useState('')
  return (
    <div className="flex h-full flex-col">
      <h2 className="px-6 pt-6 pb-9 text-2xl font-semibold">Search</h2>
      <div className="px-4 pb-6">
        <SearchInput value={q} onChange={setQ} autoFocus />
      </div>
      <div className="h-px bg-line" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <SearchResults q={q} />
      </div>
    </div>
  )
}

export function SearchInput({ value, onChange, autoFocus, onFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean; onFocus?: () => void }) {
  return (
    <div className="relative flex h-10 items-center rounded-lg bg-btn px-4">
      <input
        autoFocus={autoFocus}
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search"
        className="h-full w-full text-base md:text-sm"
        aria-label="Search"
      />
      {value && (
        <button aria-label="Clear" onClick={() => onChange('')} className="ml-2 flex h-4 w-4 items-center justify-center rounded-full bg-fg-3 text-bg">
          <X size={10} strokeWidth={3} />
        </button>
      )}
    </div>
  )
}

/** Recent searches when empty, live results (accounts, tags, places) while typing. Shared by panel + mobile page. */
export function SearchResults({ q, onPick }: { q: string; onPick?: () => void }) {
  const me = useMe()
  const setPanel = useUI((s) => s.setPanel)
  const [debounced, setDebounced] = useState(q)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 180)
    return () => clearTimeout(t)
  }, [q])
  const { data: res, loading } = useQuery(() => searchService.search(debounced), [debounced])
  const { data: recents = [] } = useQuery(() => searchService.recent(me.id), [me.id], ['search'])
  const { data: recentUsers = [] } = useQuery(
    () => userService.many(recents.filter((r): r is Extract<RecentSearch, { kind: 'user' }> => r.kind === 'user').map((r) => r.userId)),
    [recents.map((r) => JSON.stringify(r)).join()],
  )
  const done = () => {
    setPanel(null)
    onPick?.()
  }

  if (!q.trim())
    return (
      <div>
        <div className="flex items-center justify-between px-6 pt-4 pb-2">
          <span className="text-base font-bold">Recent</span>
          {recents.length > 0 && (
            <button className="text-sm font-semibold text-primary hover:text-link" onClick={() => searchService.clearRecent(me.id)}>
              Clear all
            </button>
          )}
        </div>
        {recents.length === 0 && <div className="flex h-48 items-center justify-center text-sm font-semibold text-fg-2">No recent searches.</div>}
        {recents.map((r, i) => {
          const remove = (
            <button aria-label="Remove" className="p-2 text-fg-2" onClick={(e) => { e.preventDefault(); searchService.removeRecent(me.id, r) }}>
              <X size={20} />
            </button>
          )
          if (r.kind === 'user') {
            const u = recentUsers.find((x) => x.id === r.userId)
            return u ? <UserRow key={i} user={u} onClick={done} right={remove} /> : null
          }
          if (r.kind === 'tag')
            return <TagRow key={i} tag={r.tag} onClick={done} right={remove} />
          return null
        })}
      </div>
    )

  if (loading && !res) return <div className="flex justify-center py-6"><Spinner size={24} /></div>
  if (!res || (!res.users.length && !res.tags.length && !res.places.length))
    return <div className="flex h-48 items-center justify-center text-sm text-fg-2">No results found.</div>
  return (
    <div className="py-2">
      {q.trim().startsWith('#') ? null : res.users.map((u) => <UserRow key={u.id} user={u} onClick={() => { searchService.addRecent(me.id, { kind: 'user', userId: u.id }); done() }} />)}
      {res.tags.map((t) => (
        <TagRow key={t.tag} tag={t.tag} count={t.count} onClick={() => { searchService.addRecent(me.id, { kind: 'tag', tag: t.tag }); done() }} />
      ))}
      {res.places.map((p) => (
        <div key={p} className="flex items-center gap-3 px-6 py-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line"><MapPin size={20} /></span>
          <span className="text-sm font-semibold">{p}</span>
        </div>
      ))}
    </div>
  )
}

export function UserRow({ user, onClick, right, sub }: { user: User; onClick?: () => void; right?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <Link to={`/${user.username}`} onClick={onClick} className="flex items-center gap-3 px-6 py-2 hover:bg-hover">
      <Avatar src={user.avatar} size={44} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-sm font-semibold">
          <span className="truncate">{user.username}</span>
          {user.verified && <Verified />}
        </div>
        <div className="truncate text-sm text-fg-2">
          {sub ?? (
            <>
              {user.fullName} · {fmt(user.followers.length)} {T.followers}
            </>
          )}
        </div>
      </div>
      {right}
    </Link>
  )
}

function TagRow({ tag, count, onClick, right }: { tag: string; count?: number; onClick?: () => void; right?: React.ReactNode }) {
  return (
    <Link to={`/explore/tags/${tag}`} onClick={onClick} className="flex items-center gap-3 px-6 py-2 hover:bg-hover">
      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line"><Hash size={20} /></span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">#{tag}</div>
        {count !== undefined && <div className="text-sm text-fg-2">{fmt(count)} posts</div>}
      </div>
      {right}
    </Link>
  )
}
