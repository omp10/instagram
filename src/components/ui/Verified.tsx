/** Original verified badge (scalloped seal in brand blue). */
export function Verified({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-label="Verified" className="inline-block shrink-0">
      <path
        fill="#0095f6"
        d="M20 1.5l4.4 3.3 5.5-.2 1.7 5.2 4.5 3.2-1.6 5.3 1.6 5.3-4.5 3.2-1.7 5.2-5.5-.2L20 38.5l-4.4-3.3-5.5.2-1.7-5.2-4.5-3.2 1.6-5.3-1.6-5.3 4.5-3.2 1.7-5.2 5.5.2z"
      />
      <path d="M13 20.5l4.6 4.6 9.4-9.6" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
