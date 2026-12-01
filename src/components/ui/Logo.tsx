import { useId } from 'react'
import { BRAND } from '../../constants/brand'

/** Original Picora mark: aperture blades + sparkle in a rounded square. */
export function LogoMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="64" x2="64" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={BRAND.gradient[0]} />
          <stop offset=".55" stopColor={BRAND.gradient[1]} />
          <stop offset="1" stopColor={BRAND.gradient[2]} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      <circle cx="32" cy="32" r="15" fill="none" stroke="#fff" strokeWidth="3.6" />
      <g fill="#fff">
        <path d="M32 17 A15 15 0 0 1 45 24.5 L34 30 Z" />
        <path d="M45 24.5 A15 15 0 0 1 45 39.5 L34.5 34 Z" opacity=".85" />
        <path d="M45 39.5 A15 15 0 0 1 32 47 L31 35.5 Z" opacity=".7" />
      </g>
      <path d="M49 9 l1.6 4.2 4.2 1.6 -4.2 1.6 -1.6 4.2 -1.6 -4.2 -4.2 -1.6 4.2 -1.6z" fill="#fff" />
    </svg>
  )
}

/** Monochrome outline mark for the collapsed sidebar (like the reference's glyph slot). */
export function LogoGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="6" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 7 L16.3 9.5 L13 11.5 Z" fill="currentColor" stroke="none" />
      <path d="M18.2 4.2 l.5 1.3 1.3.5 -1.3.5 -.5 1.3 -.5 -1.3 -1.3 -.5 1.3 -.5z" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** Script wordmark in the theme's text colour. */
export function Wordmark({ className = '', size = 32 }: { className?: string; size?: number }) {
  return (
    <span className={`font-script leading-none text-fg select-none ${className}`} style={{ fontSize: size }}>
      {BRAND.name}
    </span>
  )
}
