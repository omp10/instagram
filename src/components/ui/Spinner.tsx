export function Spinner({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={`spinner text-fg-2 ${className}`} aria-label="Loading">
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x="46" y="8" width="8" height="26" rx="4" fill="currentColor" opacity={0.25 + (i / 8) * 0.75} transform={`rotate(${i * 45} 50 50)`} />
      ))}
    </svg>
  )
}
