import { forwardRef, type CSSProperties } from 'react'
import type { StoryItem } from '../../services/types'
import { Img, Video } from '../ui/Media'

/** Gradient backgrounds offered for text-only stories. */
export const STORY_BGS = [
  'linear-gradient(160deg,#14b8a6 0%,#6366f1 55%,#a855f7 100%)',
  'linear-gradient(160deg,#f97316 0%,#ec4899 100%)',
  'linear-gradient(160deg,#0ea5e9 0%,#22c55e 100%)',
  'linear-gradient(160deg,#1e293b 0%,#475569 100%)',
  'linear-gradient(160deg,#facc15 0%,#f97316 100%)',
  'linear-gradient(160deg,#a855f7 0%,#ec4899 100%)',
]

/** Text overlay sizes are px on a 360px-wide reference canvas; scale them with the container. */
export const REF_W = 360

export type StoryText = NonNullable<StoryItem['text']>

export function textStyle(t: StoryText): CSSProperties {
  return {
    left: `${t.x * 100}%`,
    top: `${t.y * 100}%`,
    color: t.color,
    background: t.bg,
    fontSize: `calc(${t.size} * 100cqw / ${REF_W})`,
  }
}

export function TextOverlay({ text }: { text: StoryText }) {
  return (
    <div
      className="pointer-events-none absolute max-w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-[0.3em] px-[0.35em] py-[0.1em] text-center leading-tight font-semibold break-words whitespace-pre-wrap"
      style={textStyle(text)}
    >
      {text.value}
    </div>
  )
}

/** Renders one story item (image, video, or text-only background) filling its container. */
export const StoryMedia = forwardRef<
  HTMLVideoElement,
  { item: StoryItem; muted?: boolean; onEnded?: () => void; onVideoError?: () => void; preview?: boolean }
>(function StoryMedia({ item, muted = true, onEnded, onVideoError, preview }, ref) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-black [container-type:inline-size]" style={item.bg ? { background: item.bg } : undefined}>
      {item.src &&
        (item.type === 'video' ? (
          preview ? (
            <Video src={`${item.src}#t=0.3`} muted preload="metadata" className="h-full w-full object-cover" />
          ) : (
            <Video ref={ref} src={item.src} muted={muted} autoPlay onEnded={onEnded} onError={onVideoError} className="h-full w-full object-cover" />
          )
        ) : (
          <Img src={item.src} alt="" className="h-full w-full object-cover" />
        ))}
      {item.text && <TextOverlay text={item.text} />}
    </div>
  )
})
