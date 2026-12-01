import { useState, type ButtonHTMLAttributes } from 'react'
import { T } from '../../constants/terms'
import { userService } from '../../services'
import type { User } from '../../services/types'
import { useAuth } from '../../store/auth'
import { Avatar } from './Avatar'
import { ActionMenu } from './Modal'

type V = 'primary' | 'secondary' | 'link'
export function Button({ variant = 'primary', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: V }) {
  const v =
    variant === 'primary'
      ? 'bg-primary text-white hover:bg-primary-hover disabled:opacity-70'
      : variant === 'secondary'
        ? 'bg-btn text-fg hover:bg-btn-hover'
        : 'text-primary hover:text-link !px-0'
  return <button className={`inline-flex h-8 items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors ${v} ${className}`} {...rest} />
}

/** Stan / Stanning / Stan back — the follow button in this app's vocabulary. */
export function FollowButton({ user, variant = 'button', className = '' }: { user: User; variant?: 'button' | 'link'; className?: string }) {
  const me = useAuth((s) => s.me)
  const [confirm, setConfirm] = useState(false)
  if (!me || me.id === user.id) return null
  const following = me.following.includes(user.id)
  const followsMe = me.followers.includes(user.id)
  const label = following ? T.following : followsMe ? T.followBack : T.follow
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (following) setConfirm(true)
    else userService.follow(me.id, user.id)
  }
  return (
    <>
      {variant === 'link' ? (
        <button onClick={toggle} className={`text-xs font-semibold ${following ? 'text-fg hover:text-fg-2' : 'text-primary hover:text-link'} ${className}`}>
          {label}
        </button>
      ) : (
        <Button variant={following ? 'secondary' : 'primary'} onClick={toggle} className={className}>
          {label}
        </Button>
      )}
      <ActionMenu
        open={confirm}
        onClose={() => setConfirm(false)}
        title={
          <div className="flex flex-col items-center gap-4">
            <Avatar src={user.avatar} size={90} />
            <div className="text-sm">
              {T.unfollow} @{user.username}?
            </div>
          </div>
        }
        items={[{ label: T.unfollow, danger: true, onClick: () => userService.unfollow(me.id, user.id) }]}
      />
    </>
  )
}
