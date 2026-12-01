import type { CSSProperties } from 'react'
import type { Adjustments, FilterName, MediaItem } from '../services/types'

export const FILTERS: FilterName[] = ['normal', 'clarendon', 'gingham', 'moon', 'lark', 'reyes', 'juno', 'slumber', 'crema', 'ludwig', 'aden', 'perpetua']

export const FILTER_CSS: Record<FilterName, string> = {
  normal: '',
  clarendon: 'contrast(1.2) saturate(1.35)',
  gingham: 'brightness(1.05) hue-rotate(-10deg)',
  moon: 'grayscale(1) contrast(1.1) brightness(1.1)',
  lark: 'contrast(0.9) brightness(1.1) saturate(1.1)',
  reyes: 'sepia(0.22) brightness(1.1) contrast(0.85) saturate(0.75)',
  juno: 'sepia(0.35) contrast(1.15) brightness(1.15) saturate(1.8)',
  slumber: 'saturate(0.66) brightness(1.05)',
  crema: 'sepia(0.5) contrast(1.25) brightness(1.15) saturate(0.9) hue-rotate(-2deg)',
  ludwig: 'sepia(0.25) contrast(1.05) brightness(1.05) saturate(2)',
  aden: 'hue-rotate(-20deg) contrast(0.9) saturate(0.85) brightness(1.2)',
  perpetua: 'contrast(1.1) brightness(1.25) saturate(1.1)',
}

export const DEFAULT_ADJUST: Adjustments = { brightness: 0, contrast: 0, saturation: 0, warmth: 0, fade: 0, vignette: 0 }

/** Named filter + adjustments → one CSS `filter` (plus vignette shadow). */
export function adjustStyle(m: Pick<MediaItem, 'adjust' | 'filter'>): CSSProperties | undefined {
  const parts: string[] = []
  if (m.filter && m.filter !== 'normal') parts.push(FILTER_CSS[m.filter])
  const a = m.adjust
  if (a?.brightness) parts.push(`brightness(${1 + a.brightness / 200})`)
  if (a?.contrast) parts.push(`contrast(${1 + a.contrast / 200})`)
  if (a?.saturation) parts.push(`saturate(${1 + a.saturation / 100})`)
  if (a?.warmth) parts.push(a.warmth > 0 ? `sepia(${a.warmth / 250})` : `hue-rotate(${a.warmth / 5}deg)`)
  if (a?.fade) parts.push(`contrast(${1 - a.fade / 400}) brightness(${1 + a.fade / 500})`)
  if (!parts.length && !a?.vignette) return undefined
  const style: CSSProperties = {}
  if (parts.length) style.filter = parts.join(' ')
  if (a?.vignette) style.boxShadow = `inset 0 0 ${a.vignette * 1.5}px ${a.vignette / 2}px rgba(0,0,0,.6)`
  return style
}
