import { useBlackStatusBar } from '../../lib/statusbar'
import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { StoryMedia } from '../../components/story/StoryMedia'
import { StoryPlayer, startIndexFor, type StoryGroup } from '../../components/story/StoryPlayer'
import { useIsDesktop } from '../../components/story/useIsDesktop'
import { Avatar } from '../../components/ui/Avatar'
import { CloseIcon } from '../../components/ui/Icons'
import { Wordmark } from '../../components/ui/Logo'
import { Spinner } from '../../components/ui/Spinner'
import { Toast } from '../../components/ui/Toast'
import { ago } from '../../lib/time'
import { storyService, userService } from '../../services'
import { useMe } from '../../store/auth'

async function loadGroups(meId: string, username?: string, highlightId?: string): Promise<{ groups: StoryGroup[]; index: number }> {
  if (highlightId) {
    for (const u of await userService.all()) {
      const h = (await storyService.highlights(u.id)).find((x) => x.id === highlightId)
      if (h) return { groups: h.items.length ? [{ user: u, items: h.items, title: h.title, cover: h.cover }] : [], index: 0 }
    }
    return { groups: [], index: 0 }
  }
  const tray = await storyService.tray(meId)
  const users = await userService.many(tray.map((s) => s.userId))
  const groups = tray.flatMap((s) => {
    const user = users.find((u) => u.id === s.userId)
    return user ? [{ user, items: s.items }] : []
  })
  const index = groups.findIndex((g) => g.user.username === username)
  if (index >= 0) return { groups, index }
  // Not in my tray (e.g. opened from a profile I don't follow): just that user's story.
  const u = username ? await userService.byUsername(username) : null
  const s = u ? await storyService.byUser(u.id) : null
  return u && s ? { groups: [{ user: u, items: s.items }], index: 0 } : { groups: [], index: 0 }
}

const cube = {
  enter: (d: number) => ({ x: d > 0 ? '100%' : '-100%', rotateY: d > 0 ? 90 : -90, transformOrigin: d > 0 ? '0% 50%' : '100% 50%' }),
  center: { x: '0%', rotateY: 0 },
  exit: (d: number) => ({ x: d > 0 ? '-100%' : '100%', rotateY: d > 0 ? -90 : 90, transformOrigin: d > 0 ? '100% 50%' : '0% 50%' }),
}

export default function StoryViewerPage() {
  useBlackStatusBar()
  const { username, highlightId } = useParams()
  const me = useMe()
  const nav = useNavigate()
  const desktop = useIsDesktop()
  const [groups, setGroups] = useState<StoryGroup[] | null>(null)
  const [gi, setGi] = useState(0)
  const [dir, setDir] = useState(1)

  useEffect(() => {
    let alive = true
    setGroups(null)
    loadGroups(me.id, username, highlightId).then((r) => {
      if (!alive) return
      setGroups(r.groups)
      setGi(r.index)
    })
    return () => {
      alive = false
    }
    // Snapshot once per route; markSeen emits would otherwise reorder the tray mid-viewing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, highlightId])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const close = useCallback(() => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) nav(-1)
    else nav('/', { replace: true })
  }, [nav])

  const go = useCallback(
    (to: number) => {
      if (!groups) return
      if (to >= groups.length) return close()
      if (to < 0) return
      setDir(to > gi ? 1 : -1)
      setGi(to)
    },
    [groups, gi, close],
  )

  const group = groups?.[gi]
  const player = group && (
    <StoryPlayer
      key={`${gi}-${group.user.id}`}
      group={group}
      desktop={desktop}
      hasPrev={gi > 0}
      onNext={() => go(gi + 1)}
      onPrev={() => go(gi - 1)}
      onClose={close}
    />
  )

  const empty = groups && !group && (
    <div className="flex h-full flex-col items-center justify-center gap-4 text-white">
      <div className="text-lg font-semibold">This story is unavailable</div>
      <button className="text-sm font-semibold text-primary" onClick={close}>Close</button>
    </div>
  )

  if (!desktop)
    return (
      <div className="fixed inset-x-0 top-[var(--sat)] bottom-0 z-50 overflow-hidden bg-black [perspective:1000px]">
        {!groups && <div className="flex h-full items-center justify-center"><Spinner /></div>}
        {empty}
        <AnimatePresence initial={false} custom={dir}>
          {group && (
            <motion.div
              key={gi}
              custom={dir}
              variants={cube}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.38, ease: [0.3, 0.1, 0.3, 1] }}
              className="absolute inset-0 [backface-visibility:hidden]"
            >
              {player}
            </motion.div>
          )}
        </AnimatePresence>
        <Toast />
      </div>
    )

  const side = (i: number, cls = '') => {
    const g = groups?.[i]
    return g ? <PreviewCard key={g.user.id + i} group={g} meId={me.id} onClick={() => go(i)} className={cls} /> : null
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#1a1a1a] text-white">
      <Link to="/" className="absolute top-4 left-5 z-10" aria-label="Home">
        <Wordmark size={34} className="!text-white" />
      </Link>
      <button aria-label="Close" className="absolute top-4 right-4 z-10 p-2 text-white" onClick={close}>
        <CloseIcon size={28} />
      </button>
      {!groups && <div className="flex h-full items-center justify-center"><Spinner /></div>}
      {empty}
      {group && (
        <div className="flex h-full items-center justify-center gap-[clamp(24px,4vw,64px)]">
          <div className="flex flex-1 items-center justify-end gap-[clamp(16px,3vw,40px)]">
            {side(gi - 2, 'hidden xl:block')}
            {side(gi - 1)}
          </div>
          {player}
          <div className="flex flex-1 items-center justify-start gap-[clamp(16px,3vw,40px)]">
            {side(gi + 1)}
            {side(gi + 2, 'hidden xl:block')}
          </div>
        </div>
      )}
      <Toast />
    </div>
  )
}

/** Dimmed neighbouring story card shown on desktop. */
function PreviewCard({ group, meId, onClick, className = '' }: { group: StoryGroup; meId: string; onClick: () => void; className?: string }) {
  const item = group.items[startIndexFor(group, meId)]
  const unseen = group.items.some((i) => !i.viewers.includes(meId))
  return (
    <button
      onClick={onClick}
      className={`relative aspect-[9/16] h-[min(40vh,320px)] shrink-0 overflow-hidden rounded-lg ${className}`}
      aria-label={`${group.user.username}'s story`}
    >
      <StoryMedia item={item} preview />
      <div className="absolute inset-0 bg-black/45" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
        <Avatar src={group.user.avatar} size={56} ring={unseen ? 'unseen' : 'seen'} />
        <div className="max-w-full truncate px-2 text-sm font-semibold">{group.user.username}</div>
        <div className="text-sm text-white/80">{ago(item.createdAt)}</div>
      </div>
    </button>
  )
}
