import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { useEffect } from 'react'

/** Full-screen black pages (stories, vibes) override the status bar strip colour. */
let override: string | null = null

/** Keep the status-bar strip colour and the native icon colour in sync with the theme / page. */
export function syncStatusBar() {
  const darkBg = override !== null || document.documentElement.dataset.theme === 'dark'
  if (override) document.documentElement.style.setProperty('--statusbar', override)
  else document.documentElement.style.removeProperty('--statusbar')
  if (Capacitor.isNativePlatform()) {
    SystemBars.setStyle({ style: darkBg ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})
  }
}

/** Use on black full-screen pages: black strip + light status-bar icons while mounted. */
export function useBlackStatusBar(active = true) {
  useEffect(() => {
    if (!active) return
    override = '#000'
    syncStatusBar()
    return () => {
      override = null
      syncStatusBar()
    }
  }, [active])
}
