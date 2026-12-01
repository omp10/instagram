import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '../../hooks/useQuery'
import { userService } from '../../services'
import type { MediaItem, Post } from '../../services/types'
import { useSettings } from '../../store/settings'
import { MutedIcon, SoundIcon } from '../ui/Icons'
import { Img, Video } from '../ui/Media'
import { adjustStyle } from '../../lib/filters'

/** Carousel with scroll-snap swiping, arrows on hover (desktop), dots, double-tap to slay. */
export function PostMedia({
  post, onDoubleTap, index, onIndex, fit = 'ratio', className = '', dotsOutside = true,
}: {
  post: Post
  onDoubleTap?: () => void
  index: number
  onIndex: (i: number) => void
  fit?: 'ratio' | 'fill'
  className?: string
  dotsOutside?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [burst, setBurst] = useState(0)
  const [showTags, setShowTags] = useState(false)
  const lastTap = useRef(0)
  const n = post.media.length
  const ratio = Math.max(post.media[0].ratio, 0.8)

  const go = (i: number) => {
    const el = ref.current
    if (!el) return
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
  }
  const onScroll = () => {
    const el = ref.current
    if (!el) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== index) onIndex(i)
  }
  const tap = () => {
    const now = Date.now()
    if (now - lastTap.current < 300) {
      onDoubleTap?.()
      setBurst((b) => b + 1)
      lastTap.current = 0
    } else {
      lastTap.current = now
      setTimeout(() => {
        if (lastTap.current === now) setShowTags((s) => !s)
      }, 310)
    }
  }

  return (
    <div className={`relative select-none ${className}`}>
      <div
        ref={ref}
        onScroll={onScroll}
        onClick={tap}
        className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${fit === 'fill' ? 'h-full' : ''}`}
        style={fit === 'ratio' ? { aspectRatio: String(ratio) } : undefined}
      >
        {post.media.map((m, i) => (
          <div key={i} className="relative h-full w-full shrink-0 snap-center snap-always overflow-hidden bg-black/5 dark:bg-white/5">
            <Slide m={m} active={i === index} fit={fit} />
            {showTags && m.tags?.map((t) => <TagBubble key={t.userId} userId={t.userId} x={t.x} y={t.y} />)}
          </div>
        ))}
      </div>
      {post.media.some((m) => m.tags?.length) && (
        <span className="pointer-events-none absolute bottom-3 left-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white">
          <UserRound size={14} fill="white" />
        </span>
      )}
      {n > 1 && (
        <>
          {index > 0 && (
            <button aria-label="Previous" onClick={() => go(index - 1)} className="absolute top-1/2 left-3 hidden h-[26px] w-[26px] -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-black shadow md:flex">
              <ChevronLeft size={18} strokeWidth={2.5} />
            </button>
          )}
          {index < n - 1 && (
            <button aria-label="Next" onClick={() => go(index + 1)} className="absolute top-1/2 right-3 hidden h-[26px] w-[26px] -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-black shadow md:flex">
              <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          )}
          <span className="absolute top-3.5 right-3.5 rounded-full bg-black/70 px-2 py-1 text-xs font-semibold text-white md:hidden">
            {index + 1}/{n}
          </span>
          {!dotsOutside && <Dots n={n} index={index} className="absolute inset-x-0 bottom-4" light />}
        </>
      )}
      <AnimatePresence>
        {burst > 0 && (
          <motion.div
            key={burst}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1, times: [0, 0.15, 0.75, 1] }}
            onAnimationComplete={() => setBurst(0)}
          >
            <motion.svg
              viewBox="0 0 24 24"
              width={110}
              height={110}
              initial={{ scale: 0, rotate: -12 }}
              animate={{ scale: [0, 1.2, 0.95, 1, 1, 0], rotate: [-12, 6, 0, 0, 0, 0], y: [0, 0, 0, 0, 0, -60] }}
              transition={{ duration: 1, times: [0, 0.15, 0.25, 0.35, 0.75, 1] }}
              className="drop-shadow-[0_4px_18px_rgba(0,0,0,.35)]"
            >
              <defs>
                <linearGradient id="burst" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0" stopColor="var(--b1)" />
                  <stop offset=".55" stopColor="var(--b2)" />
                  <stop offset="1" stopColor="var(--b3)" />
                </linearGradient>
              </defs>
              <path fill="url(#burst)" d="M16.8 2.9a5.2 5.2 0 0 1 5 5.5c0 3.4-2.8 6-7.2 9.9L12 20.7l-2.6-2.4C5 14.4 2.2 11.8 2.2 8.4a5.2 5.2 0 0 1 5-5.5A5.3 5.3 0 0 1 12 5.6a5.3 5.3 0 0 1 4.8-2.7z" />
            </motion.svg>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Dots({ n, index, className = '', light }: { n: number; index: number; className?: string; light?: boolean }) {
  if (n < 2) return null
  return (
    <div className={`flex items-center justify-center gap-1 ${className}`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`h-1.5 w-1.5 rounded-full transition-colors ${i === index ? (light ? 'bg-white' : 'bg-primary') : light ? 'bg-white/50' : 'bg-fg-3/60'}`} />
      ))}
    </div>
  )
}

function Slide({ m, active, fit }: { m: MediaItem; active: boolean; fit: 'ratio' | 'fill' }) {
  const style = adjustStyle(m)
  if (m.type === 'video') return <FeedVideo m={m} active={active} />
  return (
    <Img
      src={m.src}
      alt={m.alt ?? ''}
      className={`h-full w-full ${fit === 'fill' ? 'object-contain' : 'object-cover'}`}
      style={style}
      loading="lazy"
    />
  )
}

/** Muted autoplay while on screen; tap the speaker to toggle sound app-wide. */
function FeedVideo({ m, active }: { m: MediaItem; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const { muted, setMuted } = useSettings()
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && e.intersectionRatio > 0.6 && active ? v.play().catch(() => {}) : v.pause()), { threshold: [0, 0.6, 1] })
    io.observe(v)
    return () => io.disconnect()
  }, [active])
  return (
    <>
      <Video ref={ref} src={m.src} muted={muted} loop className="h-full w-full object-cover" preload="metadata" />
      <button
        aria-label={muted ? 'Unmute' : 'Mute'}
        onClick={(e) => { e.stopPropagation(); setMuted(!muted) }}
        className="absolute right-3 bottom-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"
      >
        {muted ? <MutedIcon size={14} /> : <SoundIcon size={14} />}
      </button>
    </>
  )
}

function TagBubble({ userId, x, y }: { userId: string; x: number; y: number }) {
  const { data: u } = useQuery(() => userService.get(userId), [userId])
  if (!u) return null
  return (
    <Link
      to={`/${u.username}`}
      onClick={(e) => e.stopPropagation()}
      className="absolute -translate-x-1/2 rounded-md bg-black/80 px-3 py-2 text-sm font-semibold text-white"
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    >
      <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-black/80" />
      <span className="relative">{u.username}</span>
    </Link>
  )
}
