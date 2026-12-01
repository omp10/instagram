import type { ReactNode } from 'react'
import { adjustStyle } from '../../lib/filters'
import { placement, splitStyle, type Draft } from './media'

/**
 * Draws a draft inside a frame of `ratio` (width / height), applying zoom/pan
 * and, when `styled`, the filter + adjustments. The frame fits its parent box.
 */
export function MediaFrame({
  d, ratio, styled = true, children, className = '', frameRef, onPointerDown, onClick, cursor,
}: {
  d: Draft
  ratio: number
  styled?: boolean
  children?: ReactNode
  className?: string
  frameRef?: React.Ref<HTMLDivElement>
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void
  cursor?: string
}) {
  const p = placement(d, ratio)
  const s = styled ? splitStyle(adjustStyle(d)) : { media: undefined, overlay: undefined }
  const pos: React.CSSProperties = {
    position: 'absolute',
    left: `${p.left * 100}%`,
    top: `${p.top * 100}%`,
    width: `${p.wf * 100}%`,
    height: `${p.hf * 100}%`,
    maxWidth: 'none',
    ...s.media,
  }
  return (
    <div className={`flex h-full w-full items-center justify-center ${className}`}>
      <div
        ref={frameRef}
        onPointerDown={onPointerDown}
        onClick={onClick}
        className="relative max-h-full max-w-full touch-none bg-black select-none"
        style={{ aspectRatio: String(ratio), width: ratio >= 1 ? '100%' : 'auto', height: ratio >= 1 ? 'auto' : '100%', cursor }}
      >
        <div className="absolute inset-0 overflow-hidden">
          {d.type === 'video' ? (
            <video src={d.url} muted loop autoPlay playsInline style={pos} className="object-cover" />
          ) : (
            <img src={d.url} alt="" draggable={false} style={pos} className="object-cover" />
          )}
          {s.overlay && <div className="pointer-events-none absolute inset-0" style={s.overlay} />}
        </div>
        {children}
      </div>
    </div>
  )
}
