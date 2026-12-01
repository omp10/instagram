/**
 * Line icons drawn at 24px / 2px stroke to match the reference UI's icon weight.
 * Each accepts `filled` for the active state.
 */
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number; filled?: boolean }

const base = (size = 24, rest: SVGProps<SVGSVGElement>) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...rest,
})

export const HomeIcon = ({ size, filled, ...r }: P) => (
  <svg {...base(size, r)}>
    {filled ? (
      <path d="M22 23h-6.5a1 1 0 0 1-1-1v-5.2a2.5 2.5 0 0 0-5 0V22a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V10.6a1 1 0 0 1 .4-.8L11.4 1.7a1 1 0 0 1 1.2 0l10 8.1a1 1 0 0 1 .4.8V22a1 1 0 0 1-1 1z" fill="currentColor" stroke="none" />
    ) : (
      <path d="M9.5 22v-5.2a2.5 2.5 0 0 1 5 0V22H22V10.8L12 2.7 2 10.8V22z" />
    )}
  </svg>
)

export const SearchIcon = ({ size, filled, ...r }: P) => (
  <svg {...base(size, r)} strokeWidth={filled ? 3 : 2}>
    <circle cx="10.5" cy="10.5" r="7.5" />
    <path d="M16.2 16.2 22 22" />
  </svg>
)

export const ExploreIcon = ({ size, filled, ...r }: P) => (
  <svg {...base(size, r)}>
    {filled ? (
      <>
        <circle cx="12" cy="12" r="11" fill="currentColor" stroke="none" />
        <path d="m15.9 8.1-2.4 5.4-5.4 2.4 2.4-5.4z" fill="var(--bg)" stroke="var(--bg)" strokeWidth="1.6" />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="m16.2 7.8-2.9 5.5-5.5 2.9 2.9-5.5z" />
      </>
    )}
  </svg>
)

/** "Vibes" (short video) — clapper-like rounded square with play. */
export const VibesIcon = ({ size, filled, ...r }: P) => (
  <svg {...base(size, r)}>
    {filled ? (
      <>
        <rect x="2" y="2" width="20" height="20" rx="5.5" fill="currentColor" stroke="none" />
        <path d="M2.5 8h19M9 2.5 11.5 8M15.5 2.5 18 8" stroke="var(--bg)" />
        <path d="M10 11.3v6.2l5.2-3.1z" fill="var(--bg)" stroke="var(--bg)" strokeWidth="1.2" />
      </>
    ) : (
      <>
        <rect x="2" y="2" width="20" height="20" rx="5.5" />
        <path d="M2.5 8h19M9 2.5 11.5 8M15.5 2.5 18 8" />
        <path d="M10 11.3v6.2l5.2-3.1z" fill="currentColor" strokeWidth="1.2" />
      </>
    )}
  </svg>
)

/** Messages — paper plane. */
export const MessagesIcon = ({ size, filled, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M22 3 9.2 10.1" />
    <path d="M22 3 15 21.5l-5.8-11.4L2 6.6z" fill={filled ? 'currentColor' : 'none'} />
  </svg>
)

export const HeartIcon = ({ size, filled, ...r }: P) => (
  <svg {...base(size, r)}>
    <path
      d="M16.8 2.9a5.2 5.2 0 0 1 5 5.5c0 3.4-2.8 6-7.2 9.9L12 20.7l-2.6-2.4C5 14.4 2.2 11.8 2.2 8.4a5.2 5.2 0 0 1 5-5.5A5.3 5.3 0 0 1 12 5.6a5.3 5.3 0 0 1 4.8-2.7z"
      fill={filled ? 'currentColor' : 'none'}
    />
  </svg>
)

export const CreateIcon = ({ size, filled, ...r }: P) => (
  <svg {...base(size, r)}>
    {filled ? (
      <>
        <rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" stroke="none" />
        <path d="M12 7v10M7 12h10" stroke="var(--bg)" />
      </>
    ) : (
      <>
        <rect x="2" y="2" width="20" height="20" rx="6" />
        <path d="M12 7v10M7 12h10" />
      </>
    )}
  </svg>
)

export const MenuIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M3 4h18M3 12h18M3 20h18" />
  </svg>
)

export const CommentIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M20.66 17.04A10 10 0 1 0 17 20.7L22 22z" />
  </svg>
)

export const ShareIcon = MessagesIcon

export const SaveIcon = ({ size, filled, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M20 21 12 13.4 4 21V3h16z" fill={filled ? 'currentColor' : 'none'} />
  </svg>
)

export const MoreIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    <circle cx="6" cy="12" r="1.5" fill="currentColor" />
    <circle cx="18" cy="12" r="1.5" fill="currentColor" />
  </svg>
)

export const GridIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <rect x="3" y="3" width="18" height="18" />
    <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
  </svg>
)

export const TaggedIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M10.2 18.8 12 21l1.8-2.2H19a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11.8a2 2 0 0 0 2 2z" />
    <circle cx="12" cy="9.5" r="2.8" />
    <path d="M7 16a5.5 5.5 0 0 1 10 0" />
  </svg>
)

export const ChevronDown = ({ size = 12, ...r }: P) => (
  <svg {...base(size, r)} strokeWidth={2.5}>
    <path d="m5 9 7 7 7-7" />
  </svg>
)

export const BackIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M15 4 7 12l8 8" />
  </svg>
)

export const CloseIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M20 4 4 20M4 4l16 16" />
  </svg>
)

export const MutedIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6" />
  </svg>
)
export const SoundIcon = ({ size, ...r }: P) => (
  <svg {...base(size, r)}>
    <path d="M4 9h4l5-4v14l-5-4H4zM17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" />
  </svg>
)
