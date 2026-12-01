import { syncStatusBar } from '../lib/statusbar'
import { create } from 'zustand'
import { BRAND } from '../constants/brand'

export type ThemePref = 'light' | 'dark' | 'system'
const THEME_KEY = `${BRAND.storageKey}:theme`
const MUTE_KEY = `${BRAND.storageKey}:muted`

const read = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* ignore */
  }
}

const mq = window.matchMedia('(prefers-color-scheme: dark)')

export function applyTheme(pref: ThemePref) {
  const dark = pref === 'dark' || (pref === 'system' && mq.matches)
  const el = document.documentElement
  el.dataset.theme = dark ? 'dark' : 'light'
  el.style.colorScheme = dark ? 'dark' : 'light'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#000000' : '#ffffff')
  syncStatusBar()
}

interface SettingsState {
  theme: ThemePref
  dark: boolean
  muted: boolean
  setTheme: (t: ThemePref) => void
  setMuted: (m: boolean) => void
}

const initial = (read(THEME_KEY) as ThemePref) || 'system'

export const useSettings = create<SettingsState>((set) => ({
  theme: initial,
  dark: document.documentElement.dataset.theme === 'dark',
  muted: read(MUTE_KEY) !== '0',
  setTheme: (theme) => {
    write(THEME_KEY, theme)
    applyTheme(theme)
    set({ theme, dark: document.documentElement.dataset.theme === 'dark' })
  },
  setMuted: (muted) => {
    write(MUTE_KEY, muted ? '1' : '0')
    set({ muted })
  },
}))

mq.addEventListener('change', () => {
  const { theme } = useSettings.getState()
  if (theme === 'system') {
    applyTheme('system')
    useSettings.setState({ dark: mq.matches })
  }
})
