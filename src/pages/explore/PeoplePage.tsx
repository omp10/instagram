import { Link } from 'react-router-dom'
import { TopBar } from '../../components/layout/MobileNav'
import { Avatar } from '../../components/ui/Avatar'
import { FollowButton } from '../../components/ui/Buttons'
import { Spinner } from '../../components/ui/Spinner'
import { Verified } from '../../components/ui/Verified'
import { T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { userService } from '../../services'
import { useMe } from '../../store/auth'

export default function PeoplePage() {
  const me = useMe()
  // Not re-run on 'users' so rows don't vanish right after tapping Stan.
  const { data: users } = useQuery(() => userService.suggestions(me.id, 30), [me.id])
  return (
    <div>
      <TopBar title="Discover people" />
      <div className="mx-auto max-w-[600px] pt-4 md:pt-[60px]">
        <h2 className="px-4 pb-3 text-base font-semibold">Suggested</h2>
        {!users ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center text-sm text-fg-2">No suggestions right now.</div>
        ) : (
          users.map((u) => (
            <div key={u.id} className="flex items-center gap-3 px-4 py-2">
              <Link to={`/${u.username}`} className="shrink-0">
                <Avatar src={u.avatar} size={44} />
              </Link>
              <Link to={`/${u.username}`} className="min-w-0 flex-1 leading-[18px]">
                <div className="flex items-center gap-1 text-sm font-semibold">
                  <span className="truncate">{u.username}</span>
                  {u.verified && <Verified />}
                </div>
                <div className="truncate text-sm text-fg-2">{u.fullName}</div>
                <div className="truncate text-xs text-fg-2">{T.suggested}</div>
              </Link>
              <FollowButton user={u} />
            </div>
          ))
        )}
      </div>
    </div>
  )
}
