import type { CSSProperties } from 'react'
import type { Adjustments, FilterName } from '../../services/types'

export type RatioKey = 'original' | '1:1' | '4:5' | '16:9'
export const RATIOS: { key: RatioKey; label: string }[] = [
  { key: 'original', label: 'Original' },
  { key: '1:1', label: '1:1' },
  { key: '4:5', label: '4:5' },
  { key: '16:9', label: '16:9' },
]

/** One selected file while the post is being composed. */
export interface Draft {
  id: string
  file: File
  url: string
  type: 'image' | 'video'
  /** natural width / height */
  w: number
  h: number
  zoom: number
  /** pan as a fraction of the overflow, -1..1 */
  px: number
  py: number
  filter: FilterName
  adjust: Adjustments
  tags: { userId: string; x: number; y: number }[]
}

export function ratioValue(key: RatioKey, first?: Draft): number {
  if (key === '1:1') return 1
  if (key === '4:5') return 4 / 5
  if (key === '16:9') return 16 / 9
  if (!first) return 1
  const r = first.w / first.h
  return Math.min(16 / 9, Math.max(9 / 16, r))
}

/** Size (as a fraction of the frame) and offset (as a fraction of the frame) of the media inside a crop frame. */
export function placement(d: Pick<Draft, 'w' | 'h' | 'zoom' | 'px' | 'py'>, frameRatio: number) {
  const r = d.w / d.h
  const wf = Math.max(1, r / frameRatio) * d.zoom
  const hf = Math.max(1, frameRatio / r) * d.zoom
  return { wf, hf, left: ((1 - wf) / 2) * (1 - d.px), top: ((1 - hf) / 2) * (1 - d.py) }
}

export function loadImage(url: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = () => rej(new Error('This file is not supported'))
    img.src = url
  })
}

export function loadVideo(url: string) {
  return new Promise<HTMLVideoElement>((res, rej) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.muted = true
    v.playsInline = true
    v.onloadedmetadata = () => res(v)
    v.onerror = () => rej(new Error('This file is not supported'))
    v.src = url
  })
}

const toBlob = (c: HTMLCanvasElement, q = 0.9) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not export image'))), 'image/jpeg', q))

/** Bake the crop (ratio, zoom, pan) into a 1080-wide JPEG. Filters stay as metadata. */
export async function bakeCrop(d: Draft, frameRatio: number): Promise<Blob> {
  const img = await loadImage(d.url)
  const W = 1080
  const H = Math.round(W / frameRatio)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  const p = placement(d, frameRatio)
  ctx.drawImage(img, p.left * W, p.top * H, p.wf * W, p.hf * H)
  return toBlob(c)
}

/** First frame of a video as a JPEG poster for grid thumbnails. */
export async function videoPoster(url: string): Promise<Blob | null> {
  try {
    const v = await loadVideo(url)
    await new Promise<void>((res) => {
      v.onseeked = () => res()
      v.currentTime = Math.min(0.5, (v.duration || 1) / 2)
    })
    const c = document.createElement('canvas')
    c.width = Math.min(720, v.videoWidth)
    c.height = Math.round((c.width * v.videoHeight) / v.videoWidth)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    return await toBlob(c, 0.8)
  } catch {
    return null
  }
}

/** Centre-crop an image file to a square of `size` px. */
export async function squareImage(file: File, size = 320): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const s = Math.min(img.naturalWidth, img.naturalHeight)
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size)
    return await toBlob(c, 0.9)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Split adjustStyle output: `filter` goes on the media, the vignette shadow on an overlay. */
export function splitStyle(s?: CSSProperties) {
  if (!s) return { media: undefined, overlay: undefined }
  const { boxShadow, ...media } = s
  return { media, overlay: boxShadow ? { boxShadow } : undefined }
}
