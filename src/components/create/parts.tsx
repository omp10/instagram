import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BRAND } from '../../constants/brand'

/** Tracks the md (768px) breakpoint. */
export function useIsDesktop() {
  const q = '(min-width: 768px)'
  const [v, setV] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setV(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return v
}

/** Prev / next arrows and dots over a stage. */
export function CarouselNav({ n, index, onChange }: { n: number; index: number; onChange: (i: number) => void }) {
  if (n < 2) return null
  const arrow = 'absolute top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[rgba(26,26,26,.8)] text-white hover:opacity-70'
  return (
    <>
      {index > 0 && (
        <button aria-label="Go back" className={`${arrow} left-2`} onClick={() => onChange(index - 1)}>
          <ChevronLeft size={18} />
        </button>
      )}
      {index < n - 1 && (
        <button aria-label="Next" className={`${arrow} right-2`} onClick={() => onChange(index + 1)}>
          <ChevronRight size={18} />
        </button>
      )}
      <div className="pointer-events-none absolute bottom-16 left-1/2 flex -translate-x-1/2 gap-1">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === index ? 'bg-primary' : 'bg-white/60'}`} />
        ))}
      </div>
    </>
  )
}

/** Photo + video illustration on the Select step. */
export function MediaIllustration({ active }: { active?: boolean }) {
  return (
    <svg width="96" height="78" viewBox="0 0 96 78" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" className={active ? 'text-primary' : 'text-fg'} aria-label="Icon to represent media such as images or videos">
      <g transform="rotate(-6 30 36)">
        <rect x="6" y="10" width="50" height="46" rx="8" />
        <circle cx="20" cy="24" r="4.5" />
        <path d="m8 50 13-13 9 8 8-9 16 15" />
      </g>
      <g transform="rotate(6 64 44)">
        <rect x="40" y="20" width="50" height="46" rx="8" fill="var(--bg)" />
        <path d="M59 33v20l17-10z" />
      </g>
    </svg>
  )
}

/** Animated check drawn in the brand gradient. */
export function SharedCheck() {
  const [a, b, c] = BRAND.gradient
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" aria-label="Animated checkmark">
      <defs>
        <linearGradient id="share-grad" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={a} />
          <stop offset=".5" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <motion.circle
        cx="48" cy="48" r="44" fill="none" stroke="url(#share-grad)" strokeWidth="4" strokeLinecap="round"
        initial={{ pathLength: 0, rotate: -90 }}
        animate={{ pathLength: 1, rotate: -90 }}
        style={{ originX: '50%', originY: '50%' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
      <motion.path
        d="M30 49l12 12 24-26" fill="none" stroke="url(#share-grad)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, delay: 0.55, ease: 'easeOut' }}
      />
    </svg>
  )
}

/**
 * Stage (square media area) + optional 340px side panel. On desktop the stage
 * is sized by the `--stage` CSS variable set on the modal; on mobile they stack.
 */
export function Split({ stage, panel }: { stage: React.ReactNode; panel?: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
      <div className="relative aspect-square w-full shrink-0 md:aspect-auto md:h-[var(--stage)] md:w-[var(--stage)]">{stage}</div>
      {panel && <div className="flex min-h-0 flex-1 flex-col border-sep md:w-[340px] md:flex-none md:border-l">{panel}</div>}
    </div>
  )
}
