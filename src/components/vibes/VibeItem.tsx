import { AnimatePresence, motion } from 'framer-motion'
import { Play } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { fmt, T } from '../../constants/terms'
import { postService, userService } from '../../services'
import type { Post, User } from '../../services/types'
import { useAuth, useMe } from '../../store/auth'
import { useSettings } from '../../store/settings'
import { useUI } from '../../store/ui'
import { RichText } from '../post/Caption'
import { usePostMenu } from '../post/actions'
import { Avatar } from '../ui/Avatar'
import { CommentIcon, HeartIcon, MoreIcon, MutedIcon, SaveIcon, ShareIcon, SoundIcon } from '../ui/Icons'
import { Img, Video } from '../ui/Media'
import { Verified } from '../ui/Verified'

/** One vibe: video with overlay info, tap-to-mute, double-tap slay, and the action column. */
export function VibeItem({
  post, author, active, near, index, onComment,
}: { post: Post; author?: User; active: boolean; near: boolean; index: number; onComment: (p: Post) => void }) {
  const me = useMe()
  const muted = useSettings((s) => s.muted)
  const setMuted = useSettings((s) => s.setMuted)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [flash, setFlash] = useState(0)
  const [burst, setBurst] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const media = post.media[0]
  const isVideo = media?.type === 'video'

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.muted = muted
  }, [muted])

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (active) {
      v.play().catch(() => {
        if (!v.muted) {
          setMuted(true)
          v.muted = true
          v.play().catch(() => {})
        }
      })
    } else {
      v.pause()
    }
  }, [active, setMuted])

  useEffect(() => {
    if (!active) setExpanded(false)
  }, [active])

  const liked = post.likes.includes(me.id)
  const slay = () => {
    if (!liked) postService.toggleLike(post.id, me.id)
    setBurst((b) => b + 1)
  }

  // Single tap = mute toggle (after a short wait), double tap = slay.
  const last = useRef(0)
  const timer = useRef(0)
  const tap = () => {
    const now = Date.now()
    if (now - last.current < 280) {
      clearTimeout(timer.current)
      last.current = 0
      slay()
      return
    }
    last.current = now
    timer.current = window.setTimeout(() => {
      setMuted(!useSettings.getState().muted)
      setFlash((f) => f + 1)
    }, 280)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  const audio = post.audio ?? `${author?.username ?? 'unknown'} · Original audio`

  return (
    <section
      data-index={index}
      className="relative flex h-[calc(100dvh_-_48px_-_var(--sat)_-_var(--sab))] snap-start snap-always justify-center bg-black md:h-dvh md:items-end md:gap-4 md:bg-transparent md:pb-4"
    >
      <div className="relative h-full w-full overflow-hidden bg-black md:aspect-[9/16] md:h-[calc(100dvh-32px)] md:w-auto md:rounded-lg">
        {media &&
          (isVideo ? (
            <Video
              ref={videoRef}
              src={near ? media.src : undefined}
              poster={media.poster}
              loop
              muted={muted}
              preload={near ? 'auto' : 'none'}
              className="h-full w-full object-cover"
            />
          ) : (
            <Img src={media.src} alt={media.alt ?? ''} className="h-full w-full object-cover" />
          ))}

        <div className="absolute inset-0" onClick={tap} />

        {/* Mute flash */}
        <AnimatePresence>
          {flash > 0 && (
            <motion.div
              key={flash}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: [0, 1, 1, 0], scale: 1 }}
              transition={{ duration: 0.9, times: [0, 0.15, 0.7, 1] }}
            >
              <span className="rounded-full bg-black/50 p-4 text-white">{muted ? <MutedIcon size={28} /> : <SoundIcon size={28} />}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Heart burst */}
        <AnimatePresence>
          {burst > 0 && (
            <motion.div
              key={burst}
              className="pointer-events-none absolute inset-0 flex items-center justify-center text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.35)]"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0, 1.2, 0.95, 1], rotate: [-15, 0, 0, 0], y: [0, 0, 0, -40] }}
              transition={{ duration: 1, times: [0, 0.25, 0.6, 1] }}
            >
              <HeartIcon filled size={96} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Desktop mute button */}
        {isVideo && (
          <button
            aria-label={muted ? 'Unmute' : 'Mute'}
            onClick={() => setMuted(!muted)}
            className="absolute top-4 right-4 hidden h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white md:flex"
          >
            {muted ? <MutedIcon size={14} /> : <SoundIcon size={14} />}
          </button>
        )}

        {/* Bottom info */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 via-black/20 to-transparent pt-24 pr-[72px] pb-4 pl-4 text-white md:pr-4">
          {author && (
            <div className="pointer-events-auto flex items-center gap-2.5">
              <Link to={`/${author.username}`} className="shrink-0">
                <Avatar src={author.avatar} size={32} />
              </Link>
              <Link to={`/${author.username}`} className="flex min-w-0 items-center gap-1 text-sm font-semibold">
                <span className="truncate">{author.username}</span>
                {author.verified && <Verified />}
              </Link>
              <StanOutline user={author} />
            </div>
          )}
          {post.caption && (
            <div className="pointer-events-auto mt-2.5 text-sm leading-[18px] [&_a]:font-semibold [&_a]:text-white">
              {expanded ? (
                <div className="no-scrollbar max-h-[40vh] overflow-y-auto whitespace-pre-line" onClick={() => setExpanded(false)}>
                  <RichText text={post.caption} />
                </div>
              ) : (
                <button className="flex w-full min-w-0 text-left" onClick={() => setExpanded(true)}>
                  <span className="min-w-0 truncate">{post.caption.split('\n')[0]}</span>
                  {(post.caption.length > 40 || post.caption.includes('\n')) && <span className="ml-1 shrink-0 text-white/70">more</span>}
                </button>
              )}
            </div>
          )}
          <div className="mt-2.5 flex items-center gap-3 text-[13px]">
            <div className="flex min-w-0 items-center gap-1.5">
              <span aria-hidden>♫</span>
              <Marquee text={audio} />
            </div>
            {post.views != null && (
              <span className="flex shrink-0 items-center gap-1 text-white/90">
                <Play size={12} fill="currentColor" />
                {fmt(post.views)}
              </span>
            )}
          </div>
        </div>

        {/* Mobile actions on the video */}
        <div className="absolute right-2 bottom-4 md:hidden">
          <Actions post={post} author={author} overlay onComment={() => onComment(post)} />
        </div>
      </div>

      {/* Desktop actions beside the video */}
      <div className="hidden pb-2 md:block">
        <Actions post={post} author={author} onComment={() => onComment(post)} />
      </div>
    </section>
  )
}

function Actions({ post, author, overlay, onComment }: { post: Post; author?: User; overlay?: boolean; onComment: () => void }) {
  const me = useMe()
  const setShareFor = useUI((s) => s.setShareFor)
  const showToast = useUI((s) => s.showToast)
  const { open, menu } = usePostMenu(post, author)
  const [pop, setPop] = useState(0)
  const liked = post.likes.includes(me.id)
  const saved = post.saves.includes(me.id)
  const tone = overlay ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.4)]' : 'text-fg'
  return (
    <div className={`flex flex-col items-center gap-5 ${tone}`}>
      <Action
        label={liked ? T.unlike : T.like}
        count={post.hideLikes ? undefined : post.likes.length}
        onClick={() => {
          postService.toggleLike(post.id, me.id)
          if (!liked) setPop((p) => p + 1)
        }}
      >
        <motion.span key={pop} animate={pop ? { scale: [1, 1.25, 0.95, 1] } : undefined} transition={{ duration: 0.45 }} className={`flex ${liked ? 'text-like' : ''}`}>
          <HeartIcon filled={liked} size={26} />
        </motion.span>
      </Action>
      {!post.commentsOff && (
        <Action label="Comment" count={post.commentCount} onClick={onComment}>
          <CommentIcon size={26} className="-scale-x-100" />
        </Action>
      )}
      <Action label="Share" onClick={() => setShareFor(post.id)}>
        <ShareIcon size={26} />
      </Action>
      <Action
        label={saved ? 'Remove' : 'Save'}
        onClick={() => {
          postService.toggleSave(post.id, me.id)
          if (!saved) showToast('Saved to your collection')
        }}
      >
        <SaveIcon filled={saved} size={26} />
      </Action>
      <Action label="More" onClick={open}>
        <MoreIcon size={26} />
      </Action>
      {author && (
        <Link to={`/${author.username}`} aria-label="Audio" className={`block h-7 w-7 overflow-hidden rounded-md border-2 ${overlay ? 'border-white' : 'border-fg'}`}>
          <Img src={author.avatar} alt="" className="h-full w-full object-cover" />
        </Link>
      )}
      {menu}
    </div>
  )
}

function Action({ label, count, onClick, children }: { label: string; count?: number; onClick: () => void; children: ReactNode }) {
  return (
    <button aria-label={label} onClick={onClick} className="flex flex-col items-center gap-1 transition-opacity hover:opacity-60">
      {children}
      {count != null && <span className="text-xs font-semibold">{fmt(count)}</span>}
    </button>
  )
}

/** Outline Stan / Stanning button for the white-on-video overlay. */
function StanOutline({ user }: { user: User }) {
  const me = useAuth((s) => s.me)
  if (!me || me.id === user.id) return null
  const following = me.following.includes(user.id)
  return (
    <button
      onClick={() => (following ? userService.unfollow(me.id, user.id) : userService.follow(me.id, user.id))}
      className="h-7 shrink-0 rounded-lg border border-white/70 px-3 text-[13px] font-semibold hover:bg-white/10"
    >
      {following ? T.following : T.follow}
    </button>
  )
}

/** Scrolling single-line text (audio name). */
function Marquee({ text }: { text: string }) {
  return (
    <div className="w-[150px] overflow-hidden whitespace-nowrap [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      <motion.div
        className="inline-flex"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: Math.max(6, text.length * 0.35), ease: 'linear', repeat: Infinity }}
      >
        <span className="pr-8">{text}</span>
        <span className="pr-8">{text}</span>
      </motion.div>
    </div>
  )
}
