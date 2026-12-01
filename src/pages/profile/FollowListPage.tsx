import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { FollowListModal, FollowListScreen, type FollowKind } from '../../components/profile/FollowList'
import { Spinner } from '../../components/ui/Spinner'
import { useQuery } from '../../hooks/useQuery'
import { userService } from '../../services'
import NotFound from '../NotFound'

/**
 * Stans / Stanning list. Rendered as a 400px modal over the profile when the
 * location carries `state.background` (desktop), otherwise as a full page.
 */
export default function FollowListPage() {
  const { username = '' } = useParams()
  const location = useLocation()
  const nav = useNavigate()
  const kind: FollowKind = location.pathname.replace(/\/$/, '').endsWith('/following') ? 'following' : 'followers'
  const background = (location.state as { background?: unknown } | null)?.background
  const { data: user, loading } = useQuery(() => userService.byUsername(username), [username], ['users'])

  if (!user) {
    if (loading || background) return background ? null : <div className="flex justify-center py-10"><Spinner /></div>
    return <NotFound />
  }
  if (background) return <FollowListModal user={user} kind={kind} onClose={() => nav(-1)} />
  return <FollowListScreen user={user} kind={kind} />
}
