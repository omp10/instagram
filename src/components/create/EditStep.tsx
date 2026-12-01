import { useState } from 'react'
import { adjustStyle, DEFAULT_ADJUST, FILTERS } from '../../lib/filters'
import type { Adjustments } from '../../services/types'
import { type Draft } from './media'

const ADJ: { key: keyof Adjustments; label: string; min: number }[] = [
  { key: 'brightness', label: 'Brightness', min: -100 },
  { key: 'contrast', label: 'Contrast', min: -100 },
  { key: 'saturation', label: 'Saturation', min: -100 },
  { key: 'warmth', label: 'Temperature', min: -100 },
  { key: 'fade', label: 'Fade', min: 0 },
  { key: 'vignette', label: 'Vignette', min: 0 },
]

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/** Right-hand panel of the Edit step: Filters / Adjustments. */
export function EditPanel({ d, update }: { d: Draft; update: (patch: Partial<Draft>) => void }) {
  const [tab, setTab] = useState<'filters' | 'adjust'>('filters')
  const isVideo = d.type === 'video'
  return (
    <div className="flex h-full flex-col">
      <div className="grid shrink-0 grid-cols-2 border-b border-sep text-sm font-semibold">
        {(['filters', 'adjust'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`h-11 border-b ${tab === t ? 'border-fg text-fg' : 'border-transparent text-fg-3'}`}
          >
            {t === 'filters' ? 'Filters' : 'Adjustments'}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'filters' ? (
          <div className="grid grid-cols-3 gap-x-2 gap-y-4 p-4">
            {FILTERS.map((f) => {
              const on = d.filter === f
              return (
                <button key={f} onClick={() => update({ filter: f })} className="flex flex-col items-center gap-2">
                  <span className={`block aspect-square w-full overflow-hidden rounded-sm ${on ? 'ring-2 ring-primary' : ''}`}>
                    {isVideo ? (
                      <video src={d.url} muted className="h-full w-full object-cover" style={adjustStyle({ filter: f })} />
                    ) : (
                      <img src={d.url} alt="" className="h-full w-full object-cover" style={adjustStyle({ filter: f })} />
                    )}
                  </span>
                  <span className={`text-xs ${on ? 'font-semibold text-primary' : 'text-fg-2'}`}>{cap(f)}</span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-6 px-4 py-5">
            {ADJ.map((a) => {
              const v = d.adjust[a.key]
              return (
                <div key={a.key}>
                  <div className="mb-3 flex h-5 items-center justify-between">
                    <span className="text-base">{a.label}</span>
                    {v !== DEFAULT_ADJUST[a.key] && (
                      <button className="text-sm font-semibold text-primary hover:text-link" onClick={() => update({ adjust: { ...d.adjust, [a.key]: 0 } })}>
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min={a.min}
                      max={100}
                      value={v}
                      onChange={(e) => update({ adjust: { ...d.adjust, [a.key]: Number(e.target.value) } })}
                      onDoubleClick={() => update({ adjust: { ...d.adjust, [a.key]: 0 } })}
                      className="h-0.5 flex-1 accent-[var(--fg)]"
                      aria-label={a.label}
                    />
                    <span className={`w-8 text-right text-xs ${v ? 'text-fg' : 'text-fg-3'}`}>{v}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
