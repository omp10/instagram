import { Plus, X, ZoomIn } from 'lucide-react'
import { useRef, useState } from 'react'
import { MediaFrame } from './MediaFrame'
import { RATIOS, type Draft, type RatioKey } from './media'
import { CarouselNav } from './parts'

type Pop = 'ratio' | 'zoom' | 'multi' | null

export function CropStep({
  items, active, setActive, ratio, ratioKey, setRatioKey, update, onAdd, onRemove, canAdd,
}: {
  items: Draft[]
  active: number
  setActive: (i: number) => void
  ratio: number
  ratioKey: RatioKey
  setRatioKey: (k: RatioKey) => void
  update: (i: number, patch: Partial<Draft>) => void
  onAdd: () => void
  onRemove: (i: number) => void
  canAdd: boolean
}) {
  const [pop, setPop] = useState<Pop>(null)
  const [dragging, setDragging] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const d = items[active]
  const isVideo = d.type === 'video'

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isVideo) return
    setPop(null)
    const el = frame.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const r = d.w / d.h
    const wf = Math.max(1, r / ratio) * d.zoom
    const hf = Math.max(1, ratio / r) * d.zoom
    const ox = ((wf - 1) * rect.width) / 2
    const oy = ((hf - 1) * rect.height) / 2
    const sx = e.clientX
    const sy = e.clientY
    const { px, py } = d
    setDragging(true)
    const clamp = (v: number) => Math.max(-1, Math.min(1, v))
    const move = (ev: PointerEvent) => {
      update(active, {
        px: ox > 0 ? clamp(px + (ev.clientX - sx) / ox) : 0,
        py: oy > 0 ? clamp(py + (ev.clientY - sy) / oy) : 0,
      })
    }
    const up = () => {
      setDragging(false)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const toggle = (p: Exclude<Pop, null>) => setPop((cur) => (cur === p ? null : p))
  const round = (on: boolean) =>
    `flex h-8 w-8 items-center justify-center rounded-full transition-colors ${on ? 'bg-white text-black' : 'bg-[rgba(26,26,26,.8)] text-white hover:opacity-70'}`

  return (
    <div className="relative h-full w-full bg-surface">
      <MediaFrame d={d} ratio={ratio} styled={false} frameRef={frame} onPointerDown={startDrag} cursor={isVideo ? undefined : 'grab'}>
        {!isVideo && (
          <div className={`pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 transition-opacity ${dragging ? 'opacity-100' : 'opacity-0'}`}>
            {Array.from({ length: 9 }, (_, i) => <span key={i} className="border border-white/40" />)}
          </div>
        )}
      </MediaFrame>
      <CarouselNav n={items.length} index={active} onChange={setActive} />

      {/* bottom-left: ratio + zoom */}
      <div className="absolute bottom-4 left-4 flex items-end gap-3">
        <div className="relative">
          {pop === 'ratio' && (
            <div className="absolute bottom-11 left-0 w-[120px] overflow-hidden rounded-lg bg-[rgba(26,26,26,.8)] text-white">
              {RATIOS.map((r, i) => (
                <button
                  key={r.key}
                  onClick={() => setRatioKey(r.key)}
                  className={`flex h-12 w-full items-center justify-between px-4 text-sm font-semibold ${i ? 'border-t border-white/20' : ''} ${ratioKey === r.key ? 'text-white' : 'text-white/60'}`}
                >
                  {r.label}
                  <RatioGlyph k={r.key} />
                </button>
              ))}
            </div>
          )}
          <button aria-label="Select crop" className={round(pop === 'ratio')} onClick={() => toggle('ratio')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M10 20H4v-6M14 4h6v6M4 20l7-7M20 4l-7 7" />
            </svg>
          </button>
        </div>
        {!isVideo && (
          <div className="relative">
            {pop === 'zoom' && (
              <div className="absolute bottom-11 left-0 flex h-8 w-[132px] items-center rounded-lg bg-[rgba(26,26,26,.8)] px-3">
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={d.zoom}
                  onChange={(e) => update(active, { zoom: Number(e.target.value) })}
                  className="w-full accent-white"
                  aria-label="Zoom"
                />
              </div>
            )}
            <button aria-label="Select zoom" className={round(pop === 'zoom')} onClick={() => toggle('zoom')}>
              <ZoomIn size={16} />
            </button>
          </div>
        )}
      </div>

      {/* bottom-right: multiple items */}
      <div className="absolute right-4 bottom-4">
        {pop === 'multi' && (
          <div className="absolute right-0 bottom-11 flex max-w-[calc(100vw-48px)] items-center gap-3 overflow-x-auto rounded-lg bg-[rgba(26,26,26,.8)] p-3 no-scrollbar">
            {items.map((it, i) => (
              <div key={it.id} className="relative h-[94px] w-[94px] shrink-0">
                <button onClick={() => setActive(i)} className={`h-full w-full overflow-hidden ${i === active ? '' : 'opacity-60'}`}>
                  {it.type === 'video' ? (
                    <video src={it.url} muted className="h-full w-full object-cover" />
                  ) : (
                    <img src={it.url} alt="" className="h-full w-full object-cover" />
                  )}
                </button>
                {i === active && (
                  <button
                    aria-label="Remove"
                    onClick={() => onRemove(i)}
                    className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[rgba(26,26,26,.8)] text-white"
                  >
                    <X size={12} strokeWidth={3} />
                  </button>
                )}
              </div>
            ))}
            {canAdd && (
              <button aria-label="Add" onClick={onAdd} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/30 text-white/80 hover:text-white">
                <Plus size={22} />
              </button>
            )}
          </div>
        )}
        <button aria-label="Open media gallery" className={round(pop === 'multi')} onClick={() => toggle('multi')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <rect x="7" y="7" width="14" height="14" rx="2" />
            <path d="M17 3H5a2 2 0 0 0-2 2v12" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function RatioGlyph({ k }: { k: RatioKey }) {
  const box = k === '1:1' ? [18, 18] : k === '4:5' ? [16, 20] : k === '16:9' ? [22, 12] : null
  if (!box)
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="5" width="18" height="14" rx="1" />
        <circle cx="9" cy="10" r="1.5" />
        <path d="m21 16-5-5-8 8" />
      </svg>
    )
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x={(24 - box[0]) / 2} y={(24 - box[1]) / 2} width={box[0]} height={box[1]} rx="1" />
    </svg>
  )
}
