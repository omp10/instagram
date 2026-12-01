import { useEffect, useState, type ImgHTMLAttributes, type VideoHTMLAttributes, forwardRef } from 'react'
import { mediaService } from '../../services'

/** Resolve a MediaRef (`/demo/..`, `https://..`, `idb:..`) to a usable URL. */
export function useMediaUrl(ref?: string) {
  const [url, setUrl] = useState(() => (ref && !ref.startsWith('idb:') ? ref : ''))
  useEffect(() => {
    if (!ref) return setUrl('')
    if (!ref.startsWith('idb:')) return setUrl(ref)
    let alive = true
    mediaService.resolve(ref).then((u) => alive && setUrl(u))
    return () => {
      alive = false
    }
  }, [ref])
  return url
}

export function Img({ src, ...rest }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src?: string }) {
  const url = useMediaUrl(src)
  if (!url) return <div className={`skeleton ${rest.className ?? ''}`} />
  return <img src={url} draggable={false} {...rest} />
}

export const Video = forwardRef<HTMLVideoElement, Omit<VideoHTMLAttributes<HTMLVideoElement>, 'src'> & { src?: string }>(
  function Video({ src, ...rest }, ref) {
    const url = useMediaUrl(src)
    return <video ref={ref} src={url || undefined} playsInline {...rest} />
  },
)

/** Grid thumbnail for a post: small demo thumb, uploaded image, or first frame of a video. */
export function Thumb({ media, className = '' }: { media: { type: 'image' | 'video'; src: string; poster?: string; filter?: string; adjust?: object }; className?: string }) {
  if (media.type === 'video') {
    if (media.poster) return <Img src={media.poster} className={`h-full w-full object-cover ${className}`} loading="lazy" />
    return <Video src={`${media.src}#t=0.5`} muted preload="metadata" className={`pointer-events-none h-full w-full object-cover ${className}`} />
  }
  const src = media.src.startsWith('/demo/posts/') ? media.src.replace('/demo/posts/', '/demo/thumbs/') : media.src
  return <Img src={src} className={`h-full w-full object-cover ${className}`} loading="lazy" />
}
