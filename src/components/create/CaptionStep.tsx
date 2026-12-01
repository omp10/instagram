import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, MapPin, Smile, UserPlus, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { searchService, userService } from '../../services'
import type { User } from '../../services/types'
import { useMe } from '../../store/auth'
import { Toggle } from '../layout/Sidebar'
import { Avatar } from '../ui/Avatar'
import { Verified } from '../ui/Verified'
import { MediaFrame } from './MediaFrame'
import type { Draft } from './media'
import { CarouselNav, Split } from './parts'

export interface CaptionState {
  caption: string
  location: string
  hideLikes: boolean
  commentsOff: boolean
}

const MAX = 2200
const EMOJIS = ['😂', '😮', '😍', '😢', '👏', '🔥', '🎉', '💯', '❤️', '🤣', '🥰', '😘', '😭', '😊', '🙌', '✨', '😎', '🤩', '🙏', '💖', '🥳', '😅', '👀', '💫']
const PLACES = ['Lisbon, Portugal', 'Tokyo, Japan', 'New York, New York', 'Paris, France', 'Cape Town, South Africa', 'Mexico City, Mexico', 'Seoul, South Korea', 'Bali, Indonesia', 'London, United Kingdom', 'Reykjavík, Iceland']

export function CaptionStep({
  items, active, setActive, ratio, update, state, setState,
}: {
  items: Draft[]
  active: number
  setActive: (i: number) => void
  ratio: number
  update: (i: number, patch: Partial<Draft>) => void
  state: CaptionState
  setState: (patch: Partial<CaptionState>) => void
}) {
  const me = useMe()
  const d = items[active]
  const [tagMode, setTagMode] = useState(false)
  const [pending, setPending] = useState<{ x: number; y: number } | null>(null)
  const canTag = d.type === 'image'

  const allTagIds = useMemo(() => [...new Set(items.flatMap((i) => i.tags.map((t) => t.userId)))], [items])
  const { data: tagged = [] } = useQuery(() => userService.many(allTagIds), [allTagIds.join(',')])
  const byId = (id: string) => tagged.find((u) => u.id === id)

  useEffect(() => setPending(null), [active])

  const place = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tagMode || !canTag) return
    const r = e.currentTarget.getBoundingClientRect()
    setPending({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height })
  }
  const pick = (u: User) => {
    if (!pending) return
    update(active, { tags: [...d.tags.filter((t) => t.userId !== u.id), { userId: u.id, ...pending }] })
    setPending(null)
  }

  const stage = (
    <div className="relative h-full w-full bg-surface">
      <MediaFrame d={d} ratio={ratio} onClick={place} cursor={tagMode && canTag ? 'crosshair' : undefined}>
        {tagMode && canTag && !pending && d.tags.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm font-semibold text-white drop-shadow">
            Click photo to tag people
          </div>
        )}
        {d.tags.map((t) => (
          <div
            key={t.userId}
            className="absolute z-10 -translate-x-1/2 translate-y-2"
            style={{ left: `${t.x * 100}%`, top: `${t.y * 100}%` }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="absolute -top-1.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[6px] border-b-[6px] border-x-transparent border-b-black/80" />
            <span className="flex items-center gap-1.5 rounded bg-black/80 py-1.5 pr-1.5 pl-3 text-sm font-semibold whitespace-nowrap text-white">
              {byId(t.userId)?.username ?? '…'}
              <button aria-label="Remove tag" onClick={() => update(active, { tags: d.tags.filter((x) => x.userId !== t.userId) })}>
                <X size={14} />
              </button>
            </span>
          </div>
        ))}
        {pending && (
          <TagSearch
            x={pending.x}
            y={pending.y}
            exclude={d.tags.map((t) => t.userId)}
            onPick={pick}
            onClose={() => setPending(null)}
          />
        )}
      </MediaFrame>
      <CarouselNav n={items.length} index={active} onChange={setActive} />
    </div>
  )

  const panel = (
    <div className="flex-1 md:overflow-y-auto">
      <div className="flex items-center gap-3 px-4 pt-4 pb-3.5">
        <Avatar src={me.avatar} size={28} />
        <span className="flex items-center gap-1 text-sm font-semibold">
          {me.username}
          {me.verified && <Verified />}
        </span>
      </div>
      <CaptionBox value={state.caption} onChange={(caption) => setState({ caption })} />
      <LocationField value={state.location} onChange={(location) => setState({ location })} />
      <button
        onClick={() => setTagMode((v) => !v)}
        disabled={!canTag}
        className="flex h-11 w-full items-center justify-between border-b border-sep px-4 text-base disabled:opacity-40"
      >
        <span>Tag people</span>
        <span className={`flex items-center gap-2 text-sm ${tagMode ? 'font-semibold text-primary' : 'text-fg'}`}>
          {d.tags.length > 0 && <span className="text-fg-2">{d.tags.length}</span>}
          <UserPlus size={20} />
        </span>
      </button>
      <Advanced state={state} setState={setState} />
    </div>
  )

  return <Split stage={stage} panel={panel} />
}

function CaptionBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [emoji, setEmoji] = useState(false)
  return (
    <div className="relative border-b border-sep">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, MAX))}
        maxLength={MAX}
        placeholder="Write a caption..."
        aria-label="Write a caption..."
        className="block h-[168px] w-full resize-none px-4 text-base md:text-sm"
      />
      <div className="flex items-center justify-between px-3 pb-2">
        <button aria-label="Emoji" onClick={() => setEmoji((v) => !v)} className="p-1 text-fg-2 hover:text-fg">
          <Smile size={20} />
        </button>
        <span className="text-xs text-fg-3">
          {value.length.toLocaleString('en-US')}/{MAX.toLocaleString('en-US')}
        </span>
      </div>
      <AnimatePresence>
        {emoji && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-full left-3 z-20 w-[280px] rounded-lg bg-elev p-3 shadow-[0_0_8px_rgba(0,0,0,.2)]"
          >
            <div className="mb-2 text-sm font-semibold text-fg-2">Most popular</div>
            <div className="grid grid-cols-8 gap-1">
              {EMOJIS.map((e) => (
                <button key={e} className="rounded text-xl hover:bg-hover" onClick={() => onChange((value + e).slice(0, MAX))}>
                  {e}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function LocationField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focus, setFocus] = useState(false)
  const q = value.trim()
  const { data } = useQuery(() => (q ? searchService.search(q) : Promise.resolve(null)), [q])
  const suggestions = useMemo(() => {
    const fromPosts = data?.places ?? []
    const local = PLACES.filter((p) => !q || p.toLowerCase().includes(q.toLowerCase()))
    return [...new Set([...fromPosts, ...local])].filter((p) => p !== value).slice(0, 6)
  }, [data, q, value])
  return (
    <div className="relative border-b border-sep">
      <div className="flex h-11 items-center gap-2 px-4">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 150)}
          placeholder="Add location"
          aria-label="Add location"
          className="min-w-0 flex-1 text-base placeholder:text-fg md:text-sm"
        />
        {value ? (
          <button aria-label="Clear location" onClick={() => onChange('')} className="text-fg-2">
            <X size={16} />
          </button>
        ) : (
          <MapPin size={18} />
        )}
      </div>
      {focus && suggestions.length > 0 && (
        <div className="absolute inset-x-0 top-full z-20 max-h-56 overflow-y-auto border-y border-sep bg-elev shadow-md">
          {suggestions.map((p) => (
            <button key={p} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(p); setFocus(false) }} className="block w-full px-4 py-2.5 text-left text-sm hover:bg-hover">
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Advanced({ state, setState }: { state: CaptionState; setState: (p: Partial<CaptionState>) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-sep">
      <button onClick={() => setOpen((v) => !v)} className={`flex h-11 w-full items-center justify-between px-4 text-base ${open ? 'font-semibold' : ''}`}>
        Advanced settings
        <ChevronDown size={20} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="flex flex-col gap-4 px-4 pb-4">
          <div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-base">Hide {T.like.toLowerCase()} and view counts on this post</span>
              <Toggle on={state.hideLikes} onChange={(hideLikes) => setState({ hideLikes })} />
            </div>
            <p className="mt-2 text-xs text-fg-2">
              Only you will see the total number of {T.like.toLowerCase()}s and views on this post. You can change this later from the ··· menu at the top of the post.
            </p>
          </div>
          <div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-base">Turn off commenting</span>
              <Toggle on={state.commentsOff} onChange={(commentsOff) => setState({ commentsOff })} />
            </div>
            <p className="mt-2 text-xs text-fg-2">You can change this later by going to the ··· menu at the top of your post.</p>
          </div>
        </div>
      )}
    </div>
  )
}

/** Search popover anchored at the clicked point. */
function TagSearch({ x, y, exclude, onPick, onClose }: { x: number; y: number; exclude: string[]; onPick: (u: User) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const { data } = useQuery(() => (q.trim() ? searchService.search(q.trim()).then((r) => r.users) : userService.all().then((u) => u.slice(0, 8))), [q])
  const users = (data ?? []).filter((u) => !exclude.includes(u.id))
  const below = y < 0.55
  return (
    <div
      className="absolute z-30 w-[min(338px,90%)] -translate-x-1/2 overflow-hidden rounded-lg bg-elev text-fg shadow-[0_0_10px_rgba(0,0,0,.25)]"
      style={{
        left: `${Math.min(Math.max(x, 0.3), 0.7) * 100}%`,
        ...(below ? { top: `calc(${y * 100}% + 10px)` } : { bottom: `calc(${(1 - y) * 100}% + 10px)` }),
      }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 border-b border-sep px-3 py-2">
        <span className="text-sm font-semibold">Tag:</span>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="min-w-0 flex-1 rounded bg-btn px-3 py-1 text-base md:text-sm" onKeyDown={(e) => e.key === 'Escape' && onClose()} />
        <button aria-label="Close" onClick={onClose} className="text-fg-2">
          <X size={16} />
        </button>
      </div>
      <div className="max-h-[200px] overflow-y-auto">
        {users.length === 0 && <div className="px-4 py-3 text-sm text-fg-2">No account found.</div>}
        {users.map((u) => (
          <button key={u.id} onClick={() => onPick(u)} className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-hover">
            <Avatar src={u.avatar} size={32} />
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-sm font-semibold">
                {u.username}
                {u.verified && <Verified />}
              </span>
              <span className="block truncate text-sm text-fg-2">{u.fullName}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
