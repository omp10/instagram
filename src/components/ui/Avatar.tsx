import { Img } from './Media'

type Ring = 'none' | 'unseen' | 'seen' | 'close'

/**
 * Round avatar with optional story ring. `size` is the image diameter;
 * the ring adds the gap + stroke outside it like the reference.
 */
export function Avatar({ src, size = 32, ring = 'none', className = '', alt = '' }: { src?: string; size?: number; ring?: Ring; className?: string; alt?: string }) {
  const img = src ? (
    <Img src={src} alt={alt} className="h-full w-full rounded-full object-cover" />
  ) : (
    <DefaultAvatar />
  )
  if (ring === 'none')
    return (
      <span className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-skeleton ${className}`} style={{ width: size, height: size }}>
        {img}
        <span className="pointer-events-none absolute inset-0 rounded-full border border-black/10 dark:border-white/10" />
      </span>
    )
  const stroke = size >= 56 ? 3 : 2
  const gap = size >= 56 ? 3 : 2
  const outer = size + 2 * (stroke + gap)
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${ring === 'unseen' ? 'ring-unseen' : ring === 'close' ? 'bg-[#1cd14f]' : 'bg-line'} ${className}`}
      style={{ width: outer, height: outer, padding: ring === 'seen' ? stroke - 1 : stroke }}
    >
      <span className="flex h-full w-full items-center justify-center rounded-full bg-bg" style={{ padding: ring === 'seen' ? gap + 1 : gap }}>
        <span className="block h-full w-full overflow-hidden rounded-full bg-skeleton">{img}</span>
      </span>
    </span>
  )
}

export function DefaultAvatar() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full rounded-full bg-[#dbdbdb] dark:bg-[#363636]">
      <circle cx="50" cy="40" r="18" fill="#fff" opacity=".9" />
      <path d="M18 88c4-18 18-27 32-27s28 9 32 27" fill="#fff" opacity=".9" />
    </svg>
  )
}
