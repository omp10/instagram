import { AnimatePresence, motion } from 'framer-motion'
import { Star, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useBadges } from '../../hooks/useBadges'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'
import { Avatar } from '../ui/Avatar'
import { BackIcon, ChevronDown, CreateIcon, HeartIcon, HomeIcon, MessagesIcon, SearchIcon, VibesIcon } from '../ui/Icons'
import { Wordmark } from '../ui/Logo'

/**
 * Mobile home header: script wordmark (tap → Following / Favorites), heart + messages on the right.
 * In a feed variant it shows a back arrow + the variant title instead.
 */
export function MobileHomeHeader() {
  const { notifs, messages } = useBadges()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const variant = params.get('variant')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('pointerdown', h)
    return () => window.removeEventListener('pointerdown', h)
  }, [open])

  return (
    <header className="sticky top-[var(--sat)] z-40 flex h-[60px] items-center justify-between border-b border-sep bg-bg px-4 md:hidden">
      {variant ? (
        <div className="flex items-center gap-4">
          <button aria-label="Back" onClick={() => nav('/')}>
            <BackIcon />
          </button>
          <span className="text-base font-bold capitalize">{variant}</span>
        </div>
      ) : (
        <div ref={ref} className="relative">
          <button className="flex items-center gap-1.5" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
            <Wordmark size={32} className="relative top-[2px]" />
            <ChevronDown size={14} className="mt-1" />
          </button>
          <AnimatePresence>
            {open && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, scale: 0.95, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -6 }}
                transition={{ duration: 0.12 }}
                className="absolute top-11 left-0 w-[200px] origin-top-left overflow-hidden rounded-xl bg-elev shadow-[0_4px_16px_rgba(0,0,0,.18)] dark:shadow-[0_4px_16px_rgba(0,0,0,.7)]"
              >
                <MenuRow to="/?variant=following" icon={<Users size={22} strokeWidth={1.8} />} label="Following" onClick={() => setOpen(false)} />
                <div className="h-px bg-sep" />
                <MenuRow to="/?variant=favorites" icon={<Star size={22} strokeWidth={1.8} />} label="Favorites" onClick={() => setOpen(false)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      <div className="flex items-center gap-[22px]">
        <Link to="/notifications" aria-label="Notifications" className="relative">
          <HeartIcon />
          {notifs > 0 && <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-badge ring-2 ring-bg" />}
        </Link>
        <Link to="/direct/inbox" aria-label="Messages" className="relative">
          <MessagesIcon />
          {messages > 0 && (
            <span className="absolute -top-2 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-bg bg-badge px-1 text-[11px] leading-none font-semibold text-white">
              {messages}
            </span>
          )}
        </Link>
      </div>
    </header>
  )
}

function MenuRow({ to, icon, label, onClick }: { to: string; icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <Link to={to} onClick={onClick} className="flex items-center justify-between px-4 py-3 text-[15px] font-semibold active:bg-hover">
      {label}
      {icon}
    </Link>
  )
}

/** Generic mobile top bar (back + centered title + optional right action). */
export function TopBar({ title, back = true, right, className = '' }: { title?: ReactNode; back?: boolean | string; right?: ReactNode; className?: string }) {
  const nav = useNavigate()
  return (
    <header className={`sticky top-[var(--sat)] z-40 grid h-11 grid-cols-[48px_1fr_48px] items-center border-b border-sep bg-bg px-2 md:hidden ${className}`}>
      <div>
        {back && (
          <button aria-label="Back" className="p-2" onClick={() => (typeof back === 'string' ? nav(back) : history.length > 1 ? nav(-1) : nav('/'))}>
            <BackIcon />
          </button>
        )}
      </div>
      <h1 className="truncate text-center text-base font-semibold">{title}</h1>
      <div className="flex justify-end">{right}</div>
    </header>
  )
}

/** Mobile bottom tab bar: Home, Search, Create, Vibes, Profile. */
export function BottomNav() {
  const me = useMe()
  const { pathname } = useLocation()
  const setCreateOpen = useUI((s) => s.setCreateOpen)
  const dark = pathname.startsWith('/vibes')
  const is = (p: string) => (p === '/' ? pathname === '/' : pathname.startsWith(p))
  return (
    <nav
      className={`pb-safe fixed inset-x-0 bottom-0 z-40 border-t md:hidden ${dark ? 'border-white/15 bg-black text-white' : 'border-sep bg-bg'}`}
      style={dark ? ({ "--bg": "#000" } as React.CSSProperties) : undefined}
    >
      <div className="flex h-12 items-center justify-around">
        <Link to="/" aria-label="Home" className="flex flex-1 justify-center py-3">
          <HomeIcon filled={is('/')} />
        </Link>
        <Link to="/explore" aria-label="Search & Explore" className="flex flex-1 justify-center py-3">
          <SearchIcon filled={is("/explore")} />
        </Link>
        <button aria-label="Create" onClick={() => setCreateOpen(true)} className="flex flex-1 justify-center py-3">
          <CreateIcon />
        </button>
        <Link to="/vibes" aria-label="Vibes" className="flex flex-1 justify-center py-3">
          <VibesIcon filled={is('/vibes')} />
        </Link>
        <Link to={`/${me.username}`} aria-label="Profile" className="flex flex-1 justify-center py-3">
          <span className={`flex h-[26px] w-[26px] items-center justify-center rounded-full ${is(`/${me.username}`) ? 'ring-2 ring-current' : ''}`}>
            <Avatar src={me.avatar} size={24} />
          </span>
        </Link>
      </div>
    </nav>
  )
}
