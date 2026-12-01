import { motion } from 'framer-motion'
import { Link as LinkIcon, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { messageService, postService, userService } from '../../services'
import type { Post, User } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Buttons'
import { CommentIcon, HeartIcon, SaveIcon, ShareIcon } from '../ui/Icons'
import { ActionMenu, Sheet, type MenuItem } from '../ui/Modal'

export const isDesktop = () => window.matchMedia('(min-width: 768px)').matches

/** Desktop opens a post as a modal over the current page; mobile navigates to the page. */
export function useOpenPost() {
  const nav = useNavigate()
  const location = useLocation()
  return (post: Post) => {
    if (post.kind === 'reel' && !isDesktop()) return nav(`/vibes/${post.id}`)
    nav(`/p/${post.id}`, isDesktop() ? { state: { background: location } } : undefined)
  }
}

/** Slay / comment / share ... save. */
export function ActionBar({ post, onComment, className = '' }: { post: Post; onComment: () => void; className?: string }) {
  const me = useMe()
  const setShareFor = useUI((s) => s.setShareFor)
  const showToast = useUI((s) => s.showToast)
  const liked = post.likes.includes(me.id)
  const saved = post.saves.includes(me.id)
  const [pop, setPop] = useState(0)
  return (
    <div className={`flex items-center ${className}`}>
      <motion.button
        key={pop}
        aria-label={liked ? T.unlike : T.like}
        className={`-ml-2 p-2 ${liked ? 'text-like' : 'hover:text-fg-2'}`}
        animate={pop ? { scale: [1, 1.25, 0.95, 1] } : undefined}
        transition={{ duration: 0.45 }}
        onClick={() => {
          postService.toggleLike(post.id, me.id)
          if (!liked) setPop((p) => p + 1)
        }}
      >
        <HeartIcon filled={liked} />
      </motion.button>
      <button aria-label="Comment" className="p-2 hover:text-fg-2" onClick={onComment}>
        <CommentIcon className="-scale-x-100" />
      </button>
      <button aria-label="Share" className="p-2 hover:text-fg-2" onClick={() => setShareFor(post.id)}>
        <ShareIcon />
      </button>
      <span className="flex-1" />
      <button
        aria-label={saved ? 'Remove' : 'Save'}
        className="-mr-2 p-2 hover:text-fg-2"
        onClick={() => {
          postService.toggleSave(post.id, me.id)
          if (!saved) showToast('Saved to your collection')
        }}
      >
        <SaveIcon filled={saved} />
      </button>
    </div>
  )
}

/** "Slayed by maya and others" with tiny avatars, or "123 slays". */
export function LikesLine({ post, className = '' }: { post: Post; className?: string }) {
  const me = useMe()
  const { data: users = [] } = useQuery(() => userService.many(post.likes.slice(0, 40)), [post.likes.join()])
  if (!post.likes.length)
    return <div className={`text-sm ${className}`}>Be the first to <span className="font-semibold">{T.like.toLowerCase()} this</span></div>
  if (post.hideLikes && post.authorId !== me.id) {
    const f = users.find((u) => me.following.includes(u.id))
    return f ? (
      <div className={`text-sm ${className}`}>
        {T.liked} by <Link to={`/${f.username}`} className="font-semibold">{f.username}</Link> and <span className="font-semibold">others</span>
      </div>
    ) : null
  }
  const friend = users.find((u) => me.following.includes(u.id) && u.id !== me.id)
  if (friend && post.likes.length > 1) {
    const faces = users.filter((u) => me.following.includes(u.id)).slice(0, 3)
    return (
      <div className={`flex items-center gap-1.5 text-sm ${className}`}>
        <span className="flex">
          {faces.map((u, i) => (
            <span key={u.id} className={`rounded-full border-2 border-bg ${i ? '-ml-2' : ''}`}>
              <Avatar src={u.avatar} size={14} />
            </span>
          ))}
        </span>
        <span>
          {T.liked} by <Link to={`/${friend.username}`} className="font-semibold">{friend.username}</Link> and{' '}
          <span className="font-semibold">{post.likes.length - 1 === 1 ? '1 other' : `${(post.likes.length - 1).toLocaleString()} others`}</span>
        </span>
      </div>
    )
  }
  return <div className={`text-sm font-semibold ${className}`}>{T.likes(post.likes.length)}</div>
}

/** The "..." menu for a post. */
export function usePostMenu(post: Post, author?: User) {
  const me = useMe()
  const nav = useNavigate()
  const showToast = useUI((s) => s.showToast)
  const setShareFor = useUI((s) => s.setShareFor)
  const [open, setOpen] = useState(false)
  const mine = post.authorId === me.id
  const copy = () => {
    navigator.clipboard?.writeText(`${location.origin}/p/${post.id}`).catch(() => {})
    showToast('Link copied to clipboard.')
  }
  const items: MenuItem[] = mine
    ? [
        { label: 'Delete', danger: true, onClick: () => { postService.remove(post.id); showToast('Post deleted.'); if (location.pathname.includes(post.id)) nav(`/${me.username}`) } },
        { label: post.hideLikes ? `Unhide ${T.like.toLowerCase()} count` : `Hide ${T.like.toLowerCase()} count to others`, onClick: () => postService.update(post.id, { hideLikes: !post.hideLikes }) },
        { label: post.commentsOff ? 'Turn on commenting' : 'Turn off commenting', onClick: () => postService.update(post.id, { commentsOff: !post.commentsOff }) },
        { label: 'Go to post', onClick: () => nav(`/p/${post.id}`) },
        { label: 'Share to...', onClick: () => setShareFor(post.id) },
        { label: 'Copy link', onClick: copy },
      ]
    : [
        { label: 'Report', danger: true, onClick: () => showToast('Thanks for letting us know.') },
        ...(author && me.following.includes(author.id) ? [{ label: T.unfollow, danger: true, onClick: () => userService.unfollow(me.id, author.id) }] : []),
        ...(author ? [{ label: me.favorites?.includes(author.id) ? 'Remove from favorites' : 'Add to favorites', onClick: () => userService.toggleFavorite(me.id, author.id) }] : []),
        { label: 'Go to post', onClick: () => nav(`/p/${post.id}`) },
        { label: 'Share to...', onClick: () => setShareFor(post.id) },
        { label: 'Copy link', onClick: copy },
        ...(author ? [{ label: 'About this account', onClick: () => nav(`/${author.username}`) }] : []),
      ]
  const menu = <ActionMenu open={open} onClose={() => setOpen(false)} items={items} />
  return { open: () => setOpen(true), menu }
}

/** Global share sheet: send a post to people (creates DM) or copy link. */
export function ShareSheet() {
  const shareFor = useUI((s) => s.shareFor)
  const setShareFor = useUI((s) => s.setShareFor)
  const showToast = useUI((s) => s.showToast)
  const me = useMe()
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [note, setNote] = useState('')
  const { data: users = [] } = useQuery(() => userService.many(me ? me.following : []), [me?.following.join()])
  const close = () => {
    setShareFor(null)
    setPicked([])
    setQ('')
    setNote('')
  }
  const list = users.filter((u) => !q || u.username.includes(q.toLowerCase()) || u.fullName.toLowerCase().includes(q.toLowerCase()))
  const send = async () => {
    for (const id of picked) {
      const t = await messageService.findOrCreate(me.id, id)
      await messageService.send({ threadId: t.id, senderId: me.id, postId: shareFor! })
      if (note.trim()) await messageService.send({ threadId: t.id, senderId: me.id, text: note.trim() })
    }
    showToast('Sent')
    close()
  }
  return (
    <Sheet open={!!shareFor} onClose={close} title="Share" height="75vh">
      <div className="flex items-center gap-2 border-b border-sep px-4 py-2">
        <Search size={16} className="text-fg-2" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-9 flex-1 text-sm" />
      </div>
      <div className="grid grid-cols-3 gap-y-4 px-2 py-4">
        {list.map((u) => {
          const on = picked.includes(u.id)
          return (
            <button key={u.id} className="flex flex-col items-center gap-1.5" onClick={() => setPicked((p) => (on ? p.filter((x) => x !== u.id) : [...p, u.id]))}>
              <span className="relative">
                <Avatar src={u.avatar} size={64} />
                {on && <span className="absolute right-0 bottom-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-elev bg-primary text-[11px] text-white">✓</span>}
              </span>
              <span className="w-20 truncate text-xs">{u.fullName}</span>
            </button>
          )
        })}
      </div>
      <div className="sticky bottom-0 border-t border-sep bg-elev p-4">
        {picked.length ? (
          <>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write a message..." className="mb-3 h-9 w-full text-sm" />
            <Button className="w-full" onClick={send}>Send{picked.length > 1 ? ' separately' : ''}</Button>
          </>
        ) : (
          <button
            className="flex flex-col items-center gap-1 text-xs"
            onClick={() => {
              navigator.clipboard?.writeText(`${location.origin}/p/${shareFor}`).catch(() => {})
              showToast('Link copied to clipboard.')
              close()
            }}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-btn"><LinkIcon size={20} /></span>
            Copy link
          </button>
        )}
      </div>
    </Sheet>
  )
}
