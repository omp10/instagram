import { Bookmark, Camera, Play } from 'lucide-react'
import type { ReactNode } from 'react'
import { fmt, T } from '../../constants/terms'
import type { Post } from '../../services/types'
import { useUI } from '../../store/ui'
import { CommentIcon, HeartIcon, TaggedIcon, VibesIcon } from '../ui/Icons'
import { Thumb } from '../ui/Media'
import { useOpenPost } from '../post/actions'

function CarouselGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-label="Carousel" className="drop-shadow-[0_0_2px_rgba(0,0,0,.4)]">
      <path d="M8 3h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M4 7v12a2 2 0 0 0 2 2h12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** 3-column profile grid. `vibes` switches to 9:16 tiles with view counts. */
export function ProfileGrid({ posts, vibes = false }: { posts: Post[]; vibes?: boolean }) {
  const open = useOpenPost()
  return (
    <div className="grid grid-cols-3 gap-[2px] md:gap-1">
      {posts.map((p) => {
        const m = p.media[0]
        if (!m) return null
        return (
          <button
            key={p.id}
            onClick={() => open(p)}
            className={`group relative block overflow-hidden bg-skeleton ${vibes ? 'aspect-[9/16]' : 'aspect-[3/4]'}`}
            aria-label={p.caption ? p.caption.slice(0, 80) : p.kind === 'reel' ? T.reel : T.post}
          >
            <Thumb media={m} />
            {!vibes && (
              <span className="absolute top-2 right-2 text-white">
                {p.kind === 'reel' ? (
                  <VibesIcon size={20} filled className="drop-shadow-[0_0_2px_rgba(0,0,0,.4)]" />
                ) : p.media.length > 1 ? (
                  <CarouselGlyph />
                ) : m.type === 'video' ? (
                  <Play size={20} fill="currentColor" />
                ) : null}
              </span>
            )}
            {vibes && (
              <span className="absolute bottom-2 left-2 flex items-center gap-1 text-sm font-semibold text-white drop-shadow-[0_0_2px_rgba(0,0,0,.5)]">
                <Play size={16} fill="currentColor" />
                {fmt(p.views ?? p.likes.length * 9)}
              </span>
            )}
            <span className="absolute inset-0 hidden items-center justify-center gap-7 bg-black/30 text-base font-bold text-white md:group-hover:flex">
              {!p.hideLikes && (
                <span className="flex items-center gap-1.5">
                  <HeartIcon size={20} filled />
                  {fmt(p.likes.length)}
                </span>
              )}
              {!p.commentsOff && (
                <span className="flex items-center gap-1.5">
                  <CommentIcon size={20} fill="currentColor" />
                  {fmt(p.commentCount)}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function EmptyBlock({ icon, title, text, children }: { icon: ReactNode; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[350px] flex-col items-center px-6 py-14 text-center md:py-[60px]">
      <span className="flex h-[62px] w-[62px] items-center justify-center rounded-full border-2 border-fg">{icon}</span>
      <h2 className="mt-6 text-[30px] leading-9 font-extrabold">{title}</h2>
      {text && <p className="mt-4 text-sm">{text}</p>}
      {children}
    </div>
  )
}

export function EmptyState({ tab, isMe }: { tab: 'posts' | 'vibes' | 'saved' | 'tagged'; isMe: boolean }) {
  const setCreateOpen = useUI((s) => s.setCreateOpen)
  if (tab === 'saved')
    return (
      <EmptyBlock
        icon={<Bookmark size={30} strokeWidth={1.5} />}
        title="Save"
        text="Save photos and videos that you want to see again. No one is notified, and only you can see what you've saved."
      />
    )
  if (tab === 'tagged')
    return (
      <EmptyBlock
        icon={<TaggedIcon size={30} strokeWidth={1.5} />}
        title={isMe ? 'Photos of you' : 'No Photos'}
        text={isMe ? "When people tag you in photos, they'll appear here." : undefined}
      />
    )
  if (tab === 'vibes')
    return (
      <EmptyBlock icon={<VibesIcon size={30} strokeWidth={1.5} />} title={isMe ? `Share a ${T.reel}` : `No ${T.reels} Yet`} text={isMe ? `When you share ${T.reels.toLowerCase()}, they will appear on your profile.` : undefined}>
        {isMe && (
          <button onClick={() => setCreateOpen(true)} className="mt-6 text-sm font-semibold text-primary hover:text-link">
            Create your first {T.reel.toLowerCase()}
          </button>
        )}
      </EmptyBlock>
    )
  if (!isMe) return <EmptyBlock icon={<Camera size={30} strokeWidth={1.5} />} title="No Posts Yet" />
  return (
    <EmptyBlock icon={<Camera size={30} strokeWidth={1.5} />} title="Share Photos" text="When you share photos, they will appear on your profile.">
      <button onClick={() => setCreateOpen(true)} className="mt-6 text-sm font-semibold text-primary hover:text-link">
        Share your first photo
      </button>
    </EmptyBlock>
  )
}
