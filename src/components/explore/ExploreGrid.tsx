import { useEffect, useRef } from 'react'
import { fmt } from '../../constants/terms'
import type { Post } from '../../services/types'
import { useOpenPost } from '../post/actions'
import { CommentIcon, HeartIcon, VibesIcon } from '../ui/Icons'
import { Thumb } from '../ui/Media'
import { Spinner } from '../ui/Spinner'

/** Two stacked squares: the carousel badge. */
export function CarouselIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17 3H8a3 3 0 0 0-3 3v.2h10.2A3.8 3.8 0 0 1 19 10v9h.1A3 3 0 0 0 21 16V7a4 4 0 0 0-4-4z" />
      <rect x="3" y="8" width="14" height="14" rx="3" />
    </svg>
  )
}

/** One grid tile: thumbnail, type badge, hover counts (desktop). */
export function PostTile({ post, tall = false, style }: { post: Post; tall?: boolean; style?: React.CSSProperties }) {
  const open = useOpenPost()
  const first = post.media[0]
  return (
    <button
      type="button"
      onClick={() => open(post)}
      style={style}
      className={`group relative block min-h-0 w-full overflow-hidden bg-skeleton ${tall ? 'h-full' : 'aspect-square'}`}
      aria-label={`Open ${post.kind === 'reel' ? 'vibe' : 'post'}`}
    >
      {first && (
        <div className="absolute inset-0">
          <Thumb media={first} />
        </div>
      )}
      {(post.kind === 'reel' || post.media.length > 1) && (
        <span className="absolute top-2 right-2 text-white drop-shadow-[0_0_2px_rgba(0,0,0,.5)]">
          {post.kind === 'reel' ? <VibesIcon size={20} /> : <CarouselIcon size={20} />}
        </span>
      )}
      <span className="absolute inset-0 hidden items-center justify-center gap-7 bg-black/30 text-base font-bold text-white group-hover:md:flex">
        {!post.hideLikes && (
          <span className="flex items-center gap-1.5">
            <HeartIcon size={20} filled /> {fmt(post.likes.length)}
          </span>
        )}
        {!post.commentsOff && (
          <span className="flex items-center gap-1.5">
            <CommentIcon size={20} className="fill-current" /> {fmt(post.commentCount)}
          </span>
        )}
      </span>
    </button>
  )
}

/**
 * Explore mosaic: blocks of 5 tiles over 2 rows (one tall + four squares),
 * the tall tile alternating left / right per block.
 */
export function ExploreGrid({ posts }: { posts: Post[] }) {
  const blocks: Post[][] = []
  for (let i = 0; i < posts.length; i += 5) {
    const group = posts.slice(i, i + 5)
    // prefer a vibe / video for the tall slot
    const ti = group.findIndex((p) => p.kind === 'reel' || p.media[0]?.type === 'video')
    if (ti > 0) group.unshift(...group.splice(ti, 1))
    blocks.push(group)
  }
  return (
    <div className="grid grid-flow-row-dense grid-cols-3 gap-[2px] md:gap-1">
      {blocks.flatMap((group, b) => {
        const row = 2 * b + 1
        const tallLeft = b % 2 === 0
        const smallCols = tallLeft ? [2, 3] : [1, 2]
        return group.map((p, k) => {
          if (k === 0 && group.length === 5)
            return <PostTile key={`${b}-${k}`} post={p} tall style={{ gridRow: `${row} / span 2`, gridColumn: tallLeft ? 1 : 3 }} />
          const j = group.length === 5 ? k - 1 : k
          if (group.length < 5) return <PostTile key={`${b}-${k}`} post={p} />
          return <PostTile key={`${b}-${k}`} post={p} style={{ gridRow: row + (j >= 2 ? 1 : 0), gridColumn: smallCols[j % 2] }} />
        })
      })}
    </div>
  )
}

/** Calls `onMore` when the sentinel scrolls into view; shows a spinner while `loading`. */
export function LoadMore({ onMore, loading, done }: { onMore: () => void; loading: boolean; done: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const cb = useRef(onMore)
  cb.current = onMore
  useEffect(() => {
    const el = ref.current
    if (!el || done || loading) return
    const io = new IntersectionObserver((e) => e[0].isIntersecting && cb.current(), { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [done, loading])
  if (done) return null
  return (
    <div ref={ref} className="flex h-20 items-center justify-center">
      {loading && <Spinner size={28} />}
    </div>
  )
}
