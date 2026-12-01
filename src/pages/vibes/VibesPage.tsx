import { useBlackStatusBar } from '../../lib/statusbar'
import { Camera, ChevronDown as ChevronDownIcon, ChevronUp } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CommentComposer, CommentList, type ComposerHandle } from '../../components/post/Comments'
import { useIsDesktop } from '../../components/story/useIsDesktop'
import { Sheet } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'
import { VibeItem } from '../../components/vibes/VibeItem'
import { T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { postService, userService } from '../../services'
import type { Post } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'

export default function VibesPage() {
  useBlackStatusBar()
  const { id } = useParams()
  const me = useMe()
  const desktop = useIsDesktop()
  const setCreateOpen = useUI((s) => s.setCreateOpen)
  const { data: list } = useQuery(
    async () => {
      const reels = await postService.reels(me.id)
      if (id && !reels.some((r) => r.id === id)) {
        const p = await postService.get(id)
        if (p) reels.unshift(p)
      }
      return reels
    },
    [me.id, id],
    ['posts'],
  )
  const { data: users = [] } = useQuery(() => userService.all(), [], ['users'])
  const reels = useMemo(() => list ?? [], [list])

  const scroller = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  activeRef.current = active
  const [commentsFor, setCommentsFor] = useState<string | null>(null)
  const commentPost = reels.find((p) => p.id === commentsFor) ?? null
  const composer = useRef<ComposerHandle>(null)

  const goTo = useCallback(
    (i: number) => {
      const el = scroller.current
      if (!el || i < 0 || i >= reels.length) return
      const s = el.querySelector<HTMLElement>(`[data-index="${i}"]`)
      if (s) el.scrollTo({ top: s.offsetTop, behavior: 'smooth' })
    },
    [reels.length],
  )

  // Start at /vibes/:id once data arrives.
  const started = useRef(false)
  useEffect(() => {
    if (started.current || !reels.length) return
    started.current = true
    const i = id ? Math.max(0, reels.findIndex((r) => r.id === id)) : 0
    const el = scroller.current
    const s = el?.querySelector<HTMLElement>(`[data-index="${i}"]`)
    if (el && s) el.scrollTop = s.offsetTop
    setActive(i)
  }, [reels, id])

  // Track the visible vibe.
  useEffect(() => {
    const el = scroller.current
    if (!el || !reels.length) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index))
      },
      { root: el, threshold: 0.6 },
    )
    el.querySelectorAll('[data-index]').forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [reels.length])

  // Desktop: one wheel gesture = one vibe; arrow keys too.
  useEffect(() => {
    const el = scroller.current
    if (!el || !desktop) return
    let last = 0
    let lockUntil = 0
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const now = Date.now()
      const quiet = now - last > 220
      last = now
      if (!quiet || now < lockUntil || Math.abs(e.deltaY) < 2) return
      lockUntil = now + 450
      goTo(activeRef.current + (e.deltaY > 0 ? 1 : -1))
    }
    const onKey = (e: KeyboardEvent) => {
      if (commentsFor || (e.target as HTMLElement)?.closest('input,textarea')) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        goTo(activeRef.current + 1)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        goTo(activeRef.current - 1)
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      el.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
  }, [desktop, goTo, commentsFor])

  const navBtn = 'flex h-12 w-12 items-center justify-center rounded-full bg-btn text-fg hover:bg-btn-hover disabled:opacity-0'

  return (
    <div className="relative">
      {/* Mobile header overlay */}
      <div className="pointer-events-none fixed inset-x-0 top-[var(--sat)] z-30 flex items-center justify-between px-4 pt-3 pb-6 text-white md:hidden">
        <h1 className="text-2xl font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,.4)]">{T.reels}</h1>
        <button aria-label={`Create ${T.reel.toLowerCase()}`} className="pointer-events-auto p-1 drop-shadow-[0_1px_2px_rgba(0,0,0,.4)]" onClick={() => setCreateOpen(true)}>
          <Camera size={26} strokeWidth={1.8} />
        </button>
      </div>

      <div
        ref={scroller}
        className="no-scrollbar h-[calc(100dvh_-_48px_-_var(--sat)_-_var(--sab))] snap-y snap-mandatory overflow-y-scroll overscroll-contain bg-black md:h-dvh md:bg-bg"
      >
        {!list && (
          <div className="flex h-full items-center justify-center">
            <Spinner />
          </div>
        )}
        {list && !reels.length && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-white md:text-fg">
            <div className="text-xl font-bold">No {T.reels.toLowerCase()} yet</div>
            <div className="text-sm text-white/70 md:text-fg-2">When people share {T.reels.toLowerCase()}, you'll see them here.</div>
          </div>
        )}
        {reels.map((p, i) => (
          <VibeItem
            key={p.id}
            post={p}
            index={i}
            author={users.find((u) => u.id === p.authorId)}
            active={i === active}
            near={Math.abs(i - active) <= 2}
            onComment={(post: Post) => setCommentsFor(post.id)}
          />
        ))}
      </div>

      {/* Desktop up / down */}
      {reels.length > 1 && (
        <div className="fixed top-1/2 right-6 z-20 hidden -translate-y-1/2 flex-col gap-4 md:flex">
          <button aria-label="Previous" className={navBtn} disabled={active === 0} onClick={() => goTo(active - 1)}>
            <ChevronUp size={24} />
          </button>
          <button aria-label="Next" className={navBtn} disabled={active >= reels.length - 1} onClick={() => goTo(active + 1)}>
            <ChevronDownIcon size={24} />
          </button>
        </div>
      )}

      <Sheet open={!!commentPost} onClose={() => setCommentsFor(null)} title="Comments">
        {commentPost && (
          <div className="flex h-full flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto">
              <CommentList post={commentPost} onReply={(c, u) => composer.current?.replyTo(c, u)} />
            </div>
            <CommentComposer ref={composer} post={commentPost} showEmojis={!desktop} className="border-t border-sep pb-safe" />
          </div>
        )}
      </Sheet>
    </div>
  )
}
