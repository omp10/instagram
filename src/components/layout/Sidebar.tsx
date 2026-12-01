import { AnimatePresence, motion } from 'framer-motion'
import { Activity, Bookmark, Moon, Settings, Sun, AlertCircle } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { T } from '../../constants/terms'
import { useBadges } from '../../hooks/useBadges'
import { authService } from '../../services'
import { useMe } from '../../store/auth'
import { useSettings } from '../../store/settings'
import { useUI } from '../../store/ui'
import { Avatar } from '../ui/Avatar'
import {
  CreateIcon, ExploreIcon, HeartIcon, HomeIcon, MenuIcon, MessagesIcon, SearchIcon, VibesIcon,
} from '../ui/Icons'
import { LogoGlyph, Wordmark } from '../ui/Logo'
import { NotificationsPanel } from './NotificationsPanel'
import { SearchPanel } from './SearchPanel'

/** Desktop/tablet left navigation. Full width ≥1264px, icon-only 768–1263px or when a panel is open. */
export function Sidebar() {
  const me = useMe()
  const { pathname } = useLocation()
  const { panel, togglePanel, setPanel, setCreateOpen } = useUI()
  const { notifs, messages } = useBadges()
  const [moreOpen, setMoreOpen] = useState(false)
  const narrow = !!panel || pathname.startsWith('/direct')

  useEffect(() => setPanel(null), [pathname, setPanel])
  useEffect(() => {
    if (!panel) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPanel(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [panel, setPanel])

  const is = (p: string) => !panel && (p === '/' ? pathname === '/' : pathname.startsWith(p))

  return (
    <>
      <nav
        className={`fixed inset-y-0 left-0 z-50 hidden flex-col border-r border-line bg-bg px-3 pt-2 pb-5 transition-[width] duration-200 md:flex ${narrow ? 'w-[72px]' : 'w-[72px] 2xl:w-[244px]'}`}
      >
        <Link to="/" className="mb-[19px] flex h-[73px] items-center px-3 pt-[25px] pb-4" aria-label="Home">
          <span className={narrow ? 'block' : 'block 2xl:hidden'}>
            <span className="-ml-0.5 block rounded-lg p-0.5 hover:bg-hover">
              <LogoGlyph />
            </span>
          </span>
          <span className={narrow ? 'hidden' : 'hidden 2xl:block'}>
            <Wordmark size={34} className="relative top-[3px]" />
          </span>
        </Link>
        <div className="flex flex-1 flex-col">
          <Item to="/" label="Home" narrow={narrow} icon={(a) => <HomeIcon filled={a} />} active={is('/')} />
          <Item label="Search" narrow={narrow} onClick={() => togglePanel('search')} icon={(a) => <SearchIcon filled={a} />} active={panel === 'search'} />
          <Item to="/explore" label="Explore" narrow={narrow} icon={(a) => <ExploreIcon filled={a} />} active={is('/explore')} />
          <Item to="/vibes" label={T.reels} narrow={narrow} icon={(a) => <VibesIcon filled={a} />} active={is('/vibes')} />
          <Item to="/direct/inbox" label="Messages" narrow={narrow} badge={messages} icon={(a) => <MessagesIcon filled={a} />} active={is('/direct')} />
          <Item label="Notifications" narrow={narrow} dot={notifs > 0} onClick={() => togglePanel('notifications')} icon={(a) => <HeartIcon filled={a} />} active={panel === 'notifications'} />
          <Item label="Create" narrow={narrow} onClick={() => setCreateOpen(true)} icon={(a) => <CreateIcon filled={a} />} active={false} />
          <Item
            to={`/${me.username}`}
            label="Profile"
            narrow={narrow}
            active={is(`/${me.username}`)}
            icon={(a) => (
              <span className={`flex h-6 w-6 items-center justify-center rounded-full ${a ? 'ring-2 ring-fg' : ''}`}>
                <Avatar src={me.avatar} size={a ? 22 : 24} />
              </span>
            )}
          />
        </div>
        <div className="relative">
          <Item label="More" narrow={narrow} onClick={() => setMoreOpen((o) => !o)} icon={() => <MenuIcon />} active={moreOpen} />
          <MoreMenu open={moreOpen} onClose={() => setMoreOpen(false)} />
        </div>
      </nav>
      <AnimatePresence>
        {panel && (
          <motion.aside
            key={panel}
            initial={{ x: -400 }}
            animate={{ x: 0 }}
            exit={{ x: -400 }}
            transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-y-0 left-[72px] z-40 hidden w-[397px] flex-col rounded-r-2xl border-r border-line bg-bg shadow-[4px_0_24px_rgba(0,0,0,.15)] md:flex"
          >
            {panel === 'search' ? <SearchPanel /> : <NotificationsPanel />}
          </motion.aside>
        )}
      </AnimatePresence>
      {panel && <div className="fixed inset-0 z-30 hidden md:block" onClick={() => setPanel(null)} />}
    </>
  )
}

function Item({
  to, label, icon, active, onClick, narrow, badge, dot,
}: { to?: string; label: string; icon: (active: boolean) => ReactNode; active: boolean; onClick?: () => void; narrow: boolean; badge?: number; dot?: boolean }) {
  const inner = (
    <span className="group flex h-12 items-center gap-4 rounded-lg p-3 transition-colors hover:bg-hover">
      <span className="relative transition-transform group-hover:scale-105 group-active:scale-90">
        {icon(active)}
        {!!badge && (
          <span className="absolute -top-2 -right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-bg bg-badge px-1 text-[11px] leading-none font-semibold text-white">
            {badge}
          </span>
        )}
        {dot && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-badge" />}
      </span>
      <span className={`text-base leading-5 ${active ? 'font-bold' : ''} ${narrow ? 'hidden' : 'hidden 2xl:inline'}`}>{label}</span>
    </span>
  )
  return to ? (
    <Link to={to} className="my-0.5 block" title={label}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} className="my-0.5 block w-full text-left" title={label}>
      {inner}
    </button>
  )
}

function MoreMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useMe()
  const nav = useNavigate()
  const { dark, setTheme } = useSettings()
  const [appearance, setAppearance] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return setAppearance(false)
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose()
    setTimeout(() => window.addEventListener('click', h))
    return () => window.removeEventListener('click', h)
  }, [open, onClose])
  if (!open) return null
  const row = 'flex w-full items-center gap-3 rounded-lg p-4 text-sm hover:bg-hover'
  return (
    <div ref={ref} className="absolute bottom-14 left-0 z-50 w-[266px] rounded-2xl bg-elev p-2 shadow-[0_4px_12px_rgba(0,0,0,.15)] dark:shadow-[0_4px_12px_rgba(0,0,0,.6)]">
      {appearance ? (
        <div>
          <div className="flex items-center gap-2 border-b border-sep p-4 text-base font-bold">
            <button onClick={() => setAppearance(false)} aria-label="Back" className="text-fg-2">‹</button>
            <span className="flex-1">Switch appearance</span>
            {dark ? <Moon size={18} /> : <Sun size={18} />}
          </div>
          <label className={`${row} justify-between`}>
            Dark mode
            <Toggle on={dark} onChange={(v) => setTheme(v ? 'dark' : 'light')} />
          </label>
          <button className={row} onClick={() => setTheme('system')}>Use system setting</button>
        </div>
      ) : (
        <>
          <button className={row} onClick={() => { onClose(); nav('/accounts/settings') }}><Settings size={18} />Settings</button>
          <button className={row} onClick={() => { onClose(); nav('/notifications') }}><Activity size={18} />Your activity</button>
          <button className={row} onClick={() => { onClose(); nav(`/${me.username}/saved`) }}><Bookmark size={18} />Saved</button>
          <button className={row} onClick={(e) => { e.stopPropagation(); setAppearance(true) }}>{dark ? <Moon size={18} /> : <Sun size={18} />}Switch appearance</button>
          <button className={row} onClick={() => { onClose(); nav('/accounts/settings/help') }}><AlertCircle size={18} />Report a problem</button>
          <div className="mx-[-8px] my-2 h-1.5 bg-sep" />
          <button className={row} onClick={() => { onClose(); nav('/accounts/login?switch=1') }}>Switch accounts</button>
          <div className="mx-2 h-px bg-sep" />
          <button className={row} onClick={async () => { onClose(); await authService.logout(); nav('/accounts/login') }}>Log out</button>
        </>
      )}
    </div>
  )
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={(e) => { e.preventDefault(); onChange(!on) }}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${on ? 'bg-fg' : 'bg-line'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-bg shadow transition-[left] ${on ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  )
}
