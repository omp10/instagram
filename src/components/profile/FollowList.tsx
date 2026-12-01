import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fmt, T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { userService } from '../../services'
import type { User } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'
import { SearchInput } from '../layout/SearchPanel'
import { TopBar } from '../layout/MobileNav'
import { Avatar } from '../ui/Avatar'
import { Button, FollowButton } from '../ui/Buttons'
import { CloseIcon } from '../ui/Icons'
import { ActionMenu, Modal } from '../ui/Modal'
import { Spinner } from '../ui/Spinner'
import { Verified } from '../ui/Verified'

export type FollowKind = 'followers' | 'following'

/** Search + rows of accounts for a user's Stans / Stanning. */
export function FollowListBody({ user, kind, onNavigate }: { user: User; kind: FollowKind; onNavigate?: () => void }) {
  const me = useMe()
  const [q, setQ] = useState('')
  const ids = kind === 'followers' ? user.followers : user.following
  const { data, loading } = useQuery(() => userService.many(ids), [ids.join(',')], ['users'])
  const isMe = me.id === user.id
  const locked = user.isPrivate && !isMe && !me.following.includes(user.id)
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    const all = data ?? []
    return s ? all.filter((u) => u.username.toLowerCase().includes(s) || u.fullName.toLowerCase().includes(s)) : all
  }, [data, q])

  if (locked)
    return (
      <div className="px-8 py-10 text-center">
        <div className="text-sm font-semibold">This account is private</div>
        <div className="mt-1 text-sm text-fg-2">{T.follow} this account to see their {T.followers}.</div>
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-4 py-2">
        <SearchInput value={q} onChange={setQ} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {loading && !data ? (
          <div className="flex justify-center py-8"><Spinner size={28} /></div>
        ) : list.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-fg-2">{q ? 'No results found.' : kind === 'followers' ? `No ${T.followers} yet.` : 'Not stanning anyone yet.'}</div>
        ) : (
          list.map((u) => <Row key={u.id} u={u} removable={isMe && kind === 'followers'} onNavigate={onNavigate} />)
        )}
      </div>
    </div>
  )
}

function Row({ u, removable, onNavigate }: { u: User; removable: boolean; onNavigate?: () => void }) {
  const me = useMe()
  const showToast = useUI((s) => s.showToast)
  const [confirm, setConfirm] = useState(false)
  const iFollow = me.following.includes(u.id)
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <Link to={`/${u.username}`} onClick={onNavigate} className="shrink-0">
        <Avatar src={u.avatar} size={44} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-sm">
          <Link to={`/${u.username}`} onClick={onNavigate} className="truncate font-semibold">
            {u.username}
          </Link>
          {u.verified && <Verified />}
          {removable && !iFollow && (
            <>
              <span className="text-fg-2">·</span>
              <FollowButton user={u} variant="link" className="!text-sm" />
            </>
          )}
        </div>
        <div className="truncate text-sm text-fg-2">{u.fullName}</div>
      </div>
      {removable ? (
        <Button variant="secondary" onClick={() => setConfirm(true)}>
          Remove
        </Button>
      ) : (
        <FollowButton user={u} />
      )}
      {removable && (
        <ActionMenu
          open={confirm}
          onClose={() => setConfirm(false)}
          title={
            <div className="flex flex-col items-center gap-4">
              <Avatar src={u.avatar} size={90} />
              <div>
                <div className="text-xl">Remove {T.followersTitle.toLowerCase().replace(/s$/, '')}?</div>
                <div className="mt-2 text-sm text-fg-2">We won't tell {u.username} they were removed from your {T.followers}.</div>
              </div>
            </div>
          }
          items={[
            {
              label: 'Remove',
              danger: true,
              onClick: () => userService.removeFollower(me.id, u.id).then(() => showToast(`Removed ${u.username}.`)),
            },
          ]}
        />
      )}
    </div>
  )
}

/** Desktop 400px modal. */
export function FollowListModal({ user, kind, onClose }: { user: User; kind: FollowKind; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} closeButton={false} className="flex h-[min(400px,calc(100vh-80px))] w-[min(400px,calc(100vw-40px))] flex-col overflow-hidden rounded-xl bg-elev">
      <div className="grid h-[43px] shrink-0 grid-cols-[48px_1fr_48px] items-center border-b border-sep">
        <span />
        <h1 className="text-center text-base font-bold">{kind === 'followers' ? T.followersTitle : T.followingTitle}</h1>
        <button aria-label="Close" onClick={onClose} className="flex justify-center p-2">
          <CloseIcon size={18} />
        </button>
      </div>
      <FollowListBody user={user} kind={kind} />
    </Modal>
  )
}

/** Mobile page with a TopBar and Stans / Stanning tabs. */
export function FollowListScreen({ user, kind }: { user: User; kind: FollowKind }) {
  const tabs: { k: FollowKind; label: string }[] = [
    { k: 'followers', label: `${fmt(user.followers.length)} ${T.followers}` },
    { k: 'following', label: `${fmt(user.following.length)} ${T.following.toLowerCase()}` },
  ]
  return (
    <div className="flex min-h-[calc(100dvh-48px)] flex-col md:min-h-screen">
      <TopBar title={user.username} back={`/${user.username}`} />
      <h1 className="hidden px-4 pt-6 pb-2 text-xl font-bold md:block">{kind === 'followers' ? T.followersTitle : T.followingTitle}</h1>
      <div className="grid grid-cols-2 border-b border-sep md:hidden">
        {tabs.map((t) => (
          <Link
            key={t.k}
            to={`/${user.username}/${t.k}`}
            replace
            className={`flex h-11 items-center justify-center border-b text-sm font-semibold ${kind === t.k ? 'border-fg text-fg' : 'border-transparent text-fg-2'}`}
          >
            {t.label}
          </Link>
        ))}
      </div>
      <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col pt-1">
        <FollowListBody user={user} kind={kind} />
      </div>
    </div>
  )
}
