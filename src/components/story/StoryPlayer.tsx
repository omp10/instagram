import { useIsPresent } from 'framer-motion'
import { ChevronLeft, ChevronRight, Eye, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type PointerEvent as RPointerEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '../../hooks/useQuery'
import { ago } from '../../lib/time'
import { messageService, storyService, userService } from '../../services'
import type { StoryItem, User } from '../../services/types'
import { useMe } from '../../store/auth'
import { useSettings } from '../../store/settings'
import { useUI } from '../../store/ui'
import { UserRow } from '../layout/SearchPanel'
import { Avatar } from '../ui/Avatar'
import { CloseIcon, HeartIcon, MoreIcon, MutedIcon, ShareIcon, SoundIcon } from '../ui/Icons'
import { ActionMenu, Sheet, type MenuItem } from '../ui/Modal'
import { Verified } from '../ui/Verified'
import { StoryMedia } from './StoryMedia'

export interface StoryGroup {
  user: User
  items: StoryItem[]
  /** Highlight title + cover replace the username/avatar in the header. */
  title?: string
  cover?: string
}

const IMAGE_MS = 5000

/** First unseen item for others' stories; own stories start at the beginning. */
export function startIndexFor(g: StoryGroup, meId: string) {
  if (g.user.id === meId || g.title) return 0
  return Math.max(0, g.items.findIndex((i) => !i.viewers.includes(meId)))
}

/**
 * The active story card: progress bars, header, media, tap/hold/swipe gestures and the reply / activity footer.
 * `onNext` / `onPrev` move to the neighbouring user (the page decides whether that closes the viewer).
 */
export function StoryPlayer({
  group, desktop, onNext, onPrev, onClose, hasPrev,
}: { group: StoryGroup; desktop: boolean; onNext: () => void; onPrev: () => void; onClose: () => void; hasPrev: boolean }) {
  const me = useMe()
  const nav = useNavigate()
  const present = useIsPresent()
  const showToast = useUI((s) => s.showToast)
  const muted = useSettings((s) => s.muted)
  const setMuted = useSettings((s) => s.setMuted)
  const { user, items } = group
  const mine = user.id === me.id

  const [ii, setIi] = useState(() => startIndexFor(group, me.id))
  const item = items[Math.min(ii, items.length - 1)]
  const isVideo = item.type === 'video'

  const [userPaused, setUserPaused] = useState(false)
  const [holding, setHolding] = useState(false)
  const [focused, setFocused] = useState(false)
  const [menu, setMenu] = useState(false)
  const [viewersOpen, setViewersOpen] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const [reply, setReply] = useState('')
  const [liked, setLiked] = useState<Record<string, boolean>>({})
  const [dragY, setDragY] = useState(0)
  const paused = userPaused || holding || focused || menu || viewersOpen || !present

  const videoRef = useRef<HTMLVideoElement>(null)
  const barsRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const elapsed = useRef(0)

  // Latest navigation callbacks for timers / listeners.
  const nextRef = useRef<() => void>(() => {})
  const prevRef = useRef<() => void>(() => {})
  nextRef.current = () => (ii < items.length - 1 ? setIi(ii + 1) : onNext())
  prevRef.current = () => {
    if (ii > 0) return setIi(ii - 1)
    if (hasPrev) return onPrev()
    // First story of the first user: restart it.
    elapsed.current = 0
    if (videoRef.current) videoRef.current.currentTime = 0
  }

  const fills = () => Array.from(barsRef.current?.querySelectorAll<HTMLDivElement>('[data-fill]') ?? [])
  const setFill = (frac: number) => {
    const el = fills()[ii]
    if (el) el.style.width = `${Math.min(1, frac) * 100}%`
  }

  // New item: reset timer + bars, mark seen.
  useEffect(() => {
    elapsed.current = 0
    setVideoFailed(false)
    fills().forEach((el, i) => (el.style.width = i < ii ? '100%' : '0%'))
    if (!item.viewers.includes(me.id)) {
      item.viewers.push(me.id)
      storyService.markSeen(item.id, me.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id])

  // Progress loop.
  useEffect(() => {
    if (paused) return
    const timed = !isVideo || videoFailed
    const dur = item.duration && timed ? item.duration : IMAGE_MS
    let last = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const dt = t - last
      last = t
      if (timed) {
        elapsed.current += dt
        setFill(elapsed.current / dur)
        if (elapsed.current >= dur) return nextRef.current()
      } else {
        const v = videoRef.current
        if (v && v.duration) setFill(v.currentTime / v.duration)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, item.id, isVideo, videoFailed])

  // Play / pause the video with the viewer state.
  useEffect(() => {
    const v = videoRef.current
    if (!v || !isVideo) return
    if (paused) v.pause()
    else
      v.play().catch(() => {
        if (!v.muted) {
          setMuted(true)
          v.muted = true
          v.play().catch(() => {})
        }
      })
  }, [paused, isVideo, item.id, setMuted])

  // Desktop keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (menu || viewersOpen) return
      if (e.key === 'Escape') return focused ? inputRef.current?.blur() : onClose()
      if (focused) return
      if (e.key === 'ArrowRight') nextRef.current()
      else if (e.key === 'ArrowLeft') prevRef.current()
      else if (e.key === ' ') {
        e.preventDefault()
        setUserPaused((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu, viewersOpen, focused, onClose])

  // ---- Gestures: tap thirds, press-and-hold, swipe down / sideways on mobile ----
  const g = useRef<{ x: number; y: number; t: number } | null>(null)
  const holdTimer = useRef(0)
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    g.current = { x: e.clientX, y: e.clientY, t: Date.now() }
    e.currentTarget.setPointerCapture(e.pointerId)
    holdTimer.current = window.setTimeout(() => setHolding(true), 180)
  }
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    if (!g.current || desktop) return
    const dx = e.clientX - g.current.x
    const dy = e.clientY - g.current.y
    if (dy > 0 && dy > Math.abs(dx)) setDragY(dy)
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) setHolding(true)
  }
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    clearTimeout(holdTimer.current)
    const s = g.current
    g.current = null
    setHolding(false)
    setDragY(0)
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (!desktop) {
      if (dy > 110 && dy > Math.abs(dx)) return onClose()
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? onNext() : hasPrev && onPrev()
    }
    if (Date.now() - s.t > 250 || Math.abs(dx) > 10 || Math.abs(dy) > 10) return
    const r = e.currentTarget.getBoundingClientRect()
    if (e.clientX - r.left < r.width / 3) prevRef.current()
    else nextRef.current()
  }
  const cancel = () => {
    clearTimeout(holdTimer.current)
    g.current = null
    setHolding(false)
    setDragY(0)
  }

  // ---- Actions ----
  const isLiked = liked[item.id] ?? item.likes.includes(me.id)
  const toggleLike = () => {
    setLiked((m) => ({ ...m, [item.id]: !isLiked }))
    storyService.toggleLike(item.id, me.id)
  }
  const copyLink = () => {
    navigator.clipboard?.writeText(`${location.origin}/stories/${user.username}`).catch(() => {})
    showToast('Link copied to clipboard.')
  }
  const send = async (e: FormEvent) => {
    e.preventDefault()
    const text = reply.trim()
    if (!text) return
    setReply('')
    inputRef.current?.blur()
    const th = await messageService.findOrCreate(me.id, user.id)
    await messageService.send({ threadId: th.id, senderId: me.id, text })
    showToast('Sent')
  }
  const menuItems: MenuItem[] = mine
    ? [{ label: 'Copy link', onClick: copyLink }, { label: 'Go to profile', onClick: () => nav(`/${user.username}`) }]
    : [
        { label: 'Report', danger: true, onClick: () => showToast('Thanks for letting us know.') },
        { label: 'Copy link', onClick: copyLink },
        { label: 'About this account', onClick: () => nav(`/${user.username}`) },
      ]

  const chevron = 'absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white'
  const canPrev = ii > 0 || hasPrev

  return (
    <div
      className={desktop ? 'relative aspect-[9/16] h-[min(90vh,calc((100vw-120px)*16/9))]' : 'absolute inset-0'}
      style={dragY ? { transform: `translateY(${dragY}px) scale(${1 - dragY / 1800})`, borderRadius: 12, overflow: 'hidden' } : undefined}
    >
      <div className={`absolute inset-0 overflow-hidden bg-black text-white select-none ${desktop ? 'rounded-lg' : ''}`} onContextMenu={(e) => e.preventDefault()}>
        <StoryMedia
          key={item.id}
          ref={videoRef}
          item={item}
          muted={muted}
          onEnded={() => nextRef.current()}
          onVideoError={() => setVideoFailed(true)}
        />

        {/* Tap / hold / swipe surface */}
        <div className="absolute inset-0 z-10 touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} />

        {/* Header */}
        <div className={`pointer-events-none absolute inset-x-0 top-0 z-20 bg-linear-to-b from-black/45 to-transparent px-2 pt-2 pb-10 transition-opacity ${holding ? 'opacity-0' : ''}`}>
          <div ref={barsRef} className="flex gap-[3px] px-0.5">
            {items.map((it) => (
              <div key={it.id} className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/35">
                <div data-fill className="h-full w-0 bg-white" />
              </div>
            ))}
          </div>
          <div className="pointer-events-auto mt-2.5 flex items-center gap-2 pl-1.5">
            <Link to={`/${user.username}`} className="shrink-0">
              <Avatar src={group.cover ?? user.avatar} size={32} />
            </Link>
            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <Link to={`/${user.username}`} className="flex min-w-0 items-center gap-1 font-semibold">
                <span className="truncate">{group.title ?? user.username}</span>
                {!group.title && user.verified && <Verified />}
              </Link>
              <span className="shrink-0 text-white/70">{ago(item.createdAt)}</span>
            </div>
            <span className="flex-1" />
            <button aria-label={userPaused ? 'Play' : 'Pause'} className="p-1.5" onClick={() => setUserPaused((p) => !p)}>
              {userPaused ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
            </button>
            {isVideo && (
              <button aria-label={muted ? 'Unmute' : 'Mute'} className="p-1.5" onClick={() => setMuted(!muted)}>
                {muted ? <MutedIcon size={20} /> : <SoundIcon size={20} />}
              </button>
            )}
            <button aria-label="More options" className="p-1.5" onClick={() => setMenu(true)}>
              <MoreIcon size={22} />
            </button>
            {!desktop && (
              <button aria-label="Close" className="p-1.5" onClick={onClose}>
                <CloseIcon size={22} />
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={`absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-black/40 to-transparent px-4 pt-10 pb-4 transition-opacity ${holding ? 'pointer-events-none opacity-0' : ''}`} style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
          {mine ? (
            <OwnActivity item={item} highlight={!!group.title} onOpen={() => setViewersOpen(true)} />
          ) : (
            <form onSubmit={send} className="flex items-center gap-4">
              <input
                ref={inputRef}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={`Reply to ${user.username}...`}
                aria-label={`Reply to ${user.username}`}
                className="h-11 min-w-0 flex-1 rounded-full border border-white/60 bg-transparent px-4 text-sm text-white outline-none placeholder:text-white/85 focus:border-white"
              />
              {reply.trim() ? (
                <button type="submit" className="text-sm font-semibold">Send</button>
              ) : (
                <>
                  <button type="button" aria-label={isLiked ? 'Unslay' : 'Slay'} onClick={toggleLike} className={isLiked ? 'text-like' : ''}>
                    <HeartIcon filled={isLiked} size={26} />
                  </button>
                  <button type="button" aria-label="Share" onClick={copyLink}>
                    <ShareIcon size={24} />
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        {paused && userPaused && !holding && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <span className="rounded-full bg-black/40 p-4"><Play size={36} fill="currentColor" /></span>
          </div>
        )}
      </div>

      {desktop && canPrev && (
        <button aria-label="Previous" className={`${chevron} -left-12`} onClick={() => prevRef.current()}>
          <ChevronLeft size={20} strokeWidth={2.5} />
        </button>
      )}
      {desktop && (
        <button aria-label="Next" className={`${chevron} -right-12`} onClick={() => nextRef.current()}>
          <ChevronRight size={20} strokeWidth={2.5} />
        </button>
      )}

      <ActionMenu open={menu} onClose={() => setMenu(false)} items={menuItems} />
      {mine && <ViewersSheet open={viewersOpen} onClose={() => setViewersOpen(false)} item={item} />}
    </div>
  )
}

/** Live copy of one of my items (viewers update as people watch). */
function useLiveItem(item: StoryItem) {
  const me = useMe()
  const { data } = useQuery(() => storyService.byUser(me.id), [me.id], ['stories'])
  return data?.items.find((i) => i.id === item.id) ?? item
}

function OwnActivity({ item, highlight, onOpen }: { item: StoryItem; highlight: boolean; onOpen: () => void }) {
  const me = useMe()
  const live = useLiveItem(item)
  const ids = live.viewers.filter((id) => id !== me.id)
  const { data: users = [] } = useQuery(() => userService.many(ids.slice(-3)), [ids.slice(-3).join()])
  return (
    <button onClick={onOpen} className="flex items-center gap-2 text-left">
      {users.length > 0 ? (
        <span className="flex -space-x-2">
          {users.map((u) => (
            <span key={u.id} className="rounded-full ring-2 ring-black"><Avatar src={u.avatar} size={24} /></span>
          ))}
        </span>
      ) : (
        <Eye size={22} />
      )}
      <span className="flex flex-col leading-tight">
        <span className="text-xs font-semibold">Activity</span>
        {!highlight && <span className="text-xs text-white/80">{ids.length} viewer{ids.length === 1 ? '' : 's'}</span>}
      </span>
    </button>
  )
}

function ViewersSheet({ open, onClose, item }: { open: boolean; onClose: () => void; item: StoryItem }) {
  const me = useMe()
  const nav = useNavigate()
  const live = useLiveItem(item)
  const ids = live.viewers.filter((id) => id !== me.id).reverse()
  const { data: users = [] } = useQuery(() => userService.many(ids), [ids.join()])
  return (
    <Sheet open={open} onClose={onClose} title={`${ids.length} viewer${ids.length === 1 ? '' : 's'}`} height="60vh">
      {!ids.length ? (
        <div className="px-8 py-14 text-center text-sm text-fg-2">No one has viewed this story yet.</div>
      ) : (
        <div className="py-2">
          {ids.map((id) => {
            const u = users.find((x) => x.id === id)
            if (!u) return null
            return (
              <UserRow
                key={id}
                user={u}
                onClick={() => nav(`/${u.username}`)}
                right={live.likes.includes(id) ? <HeartIcon filled size={18} className="text-like" /> : undefined}
              />
            )
          })}
        </div>
      )}
    </Sheet>
  )
}
