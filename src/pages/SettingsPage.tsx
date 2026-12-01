import { Bell, ChevronRight, CircleHelp, Lock, LogOut, Moon, RotateCcw, UserRound, Info } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../components/layout/MobileNav'
import { Toggle } from '../components/layout/Sidebar'
import { ActionMenu } from '../components/ui/Modal'
import { BRAND } from '../constants/brand'
import { T } from '../constants/terms'
import { DEMO_CREDENTIALS } from '../data/seed'
import { authService, userService } from '../services'
import { resetDB } from '../services/local/db'
import { useMe } from '../store/auth'
import { useSettings, type ThemePref } from '../store/settings'
import { useUI } from '../store/ui'

const sections = [
  { id: 'edit', label: 'Edit profile', icon: UserRound, to: '/accounts/edit' },
  { id: 'appearance', label: 'Appearance', icon: Moon },
  { id: 'privacy', label: 'Account privacy', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'help', label: 'Help', icon: CircleHelp },
  { id: 'about', label: 'About', icon: Info },
] as const

export default function SettingsPage() {
  const { section } = useParams()
  const nav = useNavigate()
  const current = section ?? (window.innerWidth >= 768 ? 'appearance' : undefined)
  return (
    <div className="mx-auto flex max-w-[935px] md:min-h-screen">
      <aside className={`w-full border-line md:w-[315px] md:border-r md:pt-9 ${section ? 'max-md:hidden' : ''}`}>
        <TopBar title="Settings and activity" />
        <h1 className="hidden px-8 pb-6 text-xl font-bold md:block">Settings</h1>
        <div className="px-2 py-2 md:px-4">
          <div className="px-4 pt-2 pb-2 text-xs font-semibold text-fg-2">How you use {BRAND.name}</div>
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => nav('to' in s ? s.to : `/accounts/settings/${s.id}`)}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3.5 text-sm hover:bg-hover ${current === s.id ? 'bg-hover font-semibold' : ''}`}
            >
              <s.icon size={22} strokeWidth={1.7} />
              <span className="flex-1 text-left">{s.label}</span>
              <ChevronRight size={16} className="text-fg-2 md:hidden" />
            </button>
          ))}
          <LogoutRow />
        </div>
      </aside>
      <section className={`min-w-0 flex-1 md:px-12 md:pt-9 ${section ? '' : 'max-md:hidden'}`}>
        <TopBar title={sections.find((s) => s.id === current)?.label} back="/accounts/settings" />
        <div className="p-4 md:p-0">{current && <Section id={current} />}</div>
      </section>
    </div>
  )
}

function LogoutRow() {
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-lg px-4 py-3.5 text-sm text-like hover:bg-hover">
        <LogOut size={22} strokeWidth={1.7} />
        Log out
      </button>
      <ActionMenu
        open={open}
        onClose={() => setOpen(false)}
        title={<div className="text-xl">Log out of your account?</div>}
        items={[{ label: 'Log out', danger: true, onClick: async () => { await authService.logout(); nav('/accounts/login') } }]}
      />
    </>
  )
}

function Card({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="mb-1 text-base font-bold">{title}</h2>
      {desc && <p className="mb-4 text-sm text-fg-2">{desc}</p>}
      <div className="rounded-2xl border border-line">{children}</div>
    </div>
  )
}

function Section({ id }: { id: string }) {
  const me = useMe()
  const { theme, setTheme } = useSettings()
  const showToast = useUI((s) => s.showToast)
  const [reset, setReset] = useState(false)
  if (id === 'appearance')
    return (
      <Card title="Appearance" desc="Choose how the app looks to you. System matches your device setting.">
        {(['light', 'dark', 'system'] as ThemePref[]).map((t, i) => (
          <label key={t} className={`flex cursor-pointer items-center justify-between px-4 py-4 text-sm capitalize ${i ? 'border-t border-sep' : ''}`}>
            {t === 'system' ? 'System default' : `${t} mode`}
            <input type="radio" name="theme" checked={theme === t} onChange={() => setTheme(t)} className="h-5 w-5 accent-[var(--fg)]" />
          </label>
        ))}
      </Card>
    )
  if (id === 'privacy')
    return (
      <Card title="Account privacy" desc={`When your account is private, only people you approve can see your posts. Your existing ${T.followers} won't be affected.`}>
        <label className="flex items-center justify-between px-4 py-4 text-sm">
          Private account
          <Toggle on={!!me.isPrivate} onChange={(v) => userService.update(me.id, { isPrivate: v })} />
        </label>
      </Card>
    )
  if (id === 'notifications')
    return (
      <Card title="Notifications" desc="Demo setting — stored on this device.">
        {['Pause all', `${T.reels} and posts`, 'Messages', `${T.followersTitle}`].map((l, i) => (
          <label key={l} className={`flex items-center justify-between px-4 py-4 text-sm ${i ? 'border-t border-sep' : ''}`}>
            {l}
            <LocalToggle k={`notif:${l}`} def={i !== 0} />
          </label>
        ))}
      </Card>
    )
  if (id === 'help')
    return (
      <>
        <Card title="Help">
          <div className="space-y-2 p-4 text-sm">
            <p>This is a frontend demo. Everything you do is saved in this browser only (localStorage + IndexedDB).</p>
            <p>
              Demo login: <b>{DEMO_CREDENTIALS.email}</b> / <b>{DEMO_CREDENTIALS.password}</b>
            </p>
          </div>
        </Card>
        <Card title="Reset demo data" desc="Restore the original demo accounts, posts and messages. Your uploads will be removed.">
          <button onClick={() => setReset(true)} className="flex w-full items-center gap-3 px-4 py-4 text-sm font-semibold text-like">
            <RotateCcw size={18} /> Reset demo data
          </button>
        </Card>
        <ActionMenu
          open={reset}
          onClose={() => setReset(false)}
          title={<div className="text-base">Reset all demo data?</div>}
          items={[{ label: 'Reset', danger: true, onClick: () => { resetDB(); showToast('Demo data reset'); setTimeout(() => location.assign('/accounts/login'), 400) } }]}
        />
      </>
    )
  if (id === 'about')
    return (
      <Card title={`About ${BRAND.name}`}>
        <div className="space-y-2 p-4 text-sm">
          <p>{BRAND.name} — a photo & video sharing demo.</p>
          <p className="text-fg-2">Demo photos from Unsplash, video clips from Mixkit. See CREDITS.md.</p>
          <Link to="/accounts/edit" className="text-primary">Edit profile</Link>
        </div>
      </Card>
    )
  return null
}

function LocalToggle({ k, def }: { k: string; def: boolean }) {
  const key = `${BRAND.storageKey}:${k}`
  const [on, setOn] = useState(() => {
    try {
      const v = localStorage.getItem(key)
      return v === null ? def : v === '1'
    } catch {
      return def
    }
  })
  return (
    <Toggle
      on={on}
      onChange={(v) => {
        setOn(v)
        try {
          localStorage.setItem(key, v ? '1' : '0')
        } catch {
          /* ignore */
        }
      }}
    />
  )
}
