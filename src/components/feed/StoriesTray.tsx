import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '../../hooks/useQuery'
import { storyService, userService } from '../../services'
import { useMe } from '../../store/auth'
import { Avatar } from '../ui/Avatar'

/** Horizontal stories row: "Your story" first, then unseen (gradient ring), then seen (grey). */
export function StoriesTray() {
  const me = useMe()
  const { data: tray } = useQuery(() => storyService.tray(me.id), [me.id], ['stories'])
  const { data: users = [] } = useQuery(() => userService.many((tray ?? []).map((s) => s.userId)), [tray?.map((s) => s.userId).join()])
  const ref = useRef<HTMLDivElement>(null)
  const [scroll, setScroll] = useState({ left: false, right: true })
  const mineStory = tray?.find((s) => s.userId === me.id)
  const others = (tray ?? []).filter((s) => s.userId !== me.id)

  const onScroll = () => {
    const el = ref.current!
    setScroll({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }
  const by = (d: number) => ref.current?.scrollBy({ left: d * 320, behavior: 'smooth' })

  if (!tray)
    return (
      <div className="flex gap-4 overflow-hidden px-3 py-3 md:px-0 md:pt-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5"><span className="skeleton h-[66px] w-[66px] rounded-full" /><span className="skeleton h-2 w-12 rounded" /></div>
        ))}
      </div>
    )
  return (
    <div className="relative border-b border-sep md:mb-4 md:border-0">
      <div ref={ref} onScroll={onScroll} className="no-scrollbar flex gap-[14px] overflow-x-auto px-3 pt-2.5 pb-2.5 md:gap-[13px] md:px-1 md:pt-2">
        <Link to={mineStory ? `/stories/${me.username}` : '/stories/create'} className="flex w-[66px] shrink-0 flex-col items-center gap-1 md:hidden">
          <span className="relative">
            <Avatar src={me.avatar} size={mineStory ? 56 : 66} ring={mineStory ? (mineStory.items.every((i) => i.viewers.includes(me.id)) ? 'seen' : 'unseen') : 'none'} />
            {!mineStory && (
              <span className="absolute right-0 bottom-0 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-bg bg-fg text-bg">
                <Plus size={14} strokeWidth={3} />
              </span>
            )}
          </span>
          <span className="w-full truncate text-center text-xs text-fg-2">Your story</span>
        </Link>
        {mineStory && (
          <Link to={`/stories/${me.username}`} className="hidden w-[66px] shrink-0 flex-col items-center gap-1 md:flex">
            <Avatar src={me.avatar} size={56} ring="seen" />
            <span className="w-full truncate text-center text-xs text-fg-2">Your story</span>
          </Link>
        )}
        {others.map((s) => {
          const u = users.find((x) => x.id === s.userId)
          if (!u) return null
          const seen = s.items.every((i) => i.viewers.includes(me.id))
          return (
            <Link key={s.userId} to={`/stories/${u.username}`} className="flex w-[66px] shrink-0 flex-col items-center gap-1">
              <Avatar src={u.avatar} size={56} ring={seen ? 'seen' : 'unseen'} />
              <span className={`w-full truncate text-center text-xs ${seen ? 'text-fg-2' : ''}`}>{u.username}</span>
            </Link>
          )
        })}
      </div>
      {scroll.left && (
        <button aria-label="Previous" onClick={() => by(-1)} className="absolute top-[30px] left-2 hidden h-6 w-6 items-center justify-center rounded-full bg-white text-black shadow-md md:flex">
          <ChevronLeft size={16} strokeWidth={3} />
        </button>
      )}
      {scroll.right && others.length > 7 && (
        <button aria-label="Next" onClick={() => by(1)} className="absolute top-[30px] right-2 hidden h-6 w-6 items-center justify-center rounded-full bg-white text-black shadow-md md:flex">
          <ChevronRight size={16} strokeWidth={3} />
        </button>
      )}
    </div>
  )
}
