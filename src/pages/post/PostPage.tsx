import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CommentComposer, CommentList, type ComposerHandle } from '../../components/post/Comments'
import { ActionBar, LikesLine, usePostMenu } from '../../components/post/actions'
import { Dots, PostMedia } from '../../components/post/PostMedia'
import { TopBar } from '../../components/layout/MobileNav'
import { Avatar } from '../../components/ui/Avatar'
import { FollowButton } from '../../components/ui/Buttons'
import { MoreIcon } from '../../components/ui/Icons'
import { Modal } from '../../components/ui/Modal'
import { Thumb } from "../../components/ui/Media"
import { Spinner } from '../../components/ui/Spinner'
import { Verified } from '../../components/ui/Verified'
import { useQuery } from '../../hooks/useQuery'
import { agoLong } from '../../lib/time'
import { postService, userService } from '../../services'
import type { Post, User } from '../../services/types'
import { useMe } from '../../store/auth'
import NotFound from '../NotFound'

function usePost() {
  const { id = '' } = useParams()
  const { data: post, loading } = useQuery(() => postService.get(id), [id], ['posts'])
  const { data: author } = useQuery(() => (post ? userService.get(post.authorId) : Promise.resolve(null)), [post?.authorId], ['users'])
  return { post, author, loading }
}

/** Full post detail. Desktop: media left + comments panel right. Mobile: stacked page. */
function PostDetail({ post, author, modal }: { post: Post; author: User; modal?: boolean }) {
  const me = useMe()
  const composer = useRef<ComposerHandle>(null)
  const [index, setIndex] = useState(0)
  const { open: openMenu, menu } = usePostMenu(post, author)
  const like = () => !post.likes.includes(me.id) && postService.toggleLike(post.id, me.id)
  const header = (
    <header className="flex h-[60px] shrink-0 items-center gap-3 border-b border-sep px-4">
      <Link to={`/${author.username}`}><Avatar src={author.avatar} size={32} /></Link>
      <div className="min-w-0 flex-1 leading-[18px]">
        <div className="flex items-center gap-1 text-sm">
          <Link to={`/${author.username}`} className="font-semibold">{author.username}</Link>
          {author.verified && <Verified />}
          {author.id !== me.id && !me.following.includes(author.id) && (
            <>
              <span>•</span>
              <FollowButton user={author} variant="link" className="!text-sm" />
            </>
          )}
        </div>
        {post.location && <div className="truncate text-xs">{post.location}</div>}
      </div>
      <button aria-label="More options" onClick={openMenu}><MoreIcon /></button>
    </header>
  )
  const footer = (
    <div className="shrink-0 border-t border-sep">
      <div className="relative px-4">
        <ActionBar post={post} onComment={() => composer.current?.focus()} className="h-[46px] pt-1.5" />
        {modal ? null : <Dots n={post.media.length} index={index} className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2" />}
      </div>
      <LikesLine post={post} className="px-4" />
      <time className="mt-1 mb-3 block px-4 text-xs text-fg-2">{agoLong(post.createdAt)}</time>
    </div>
  )
  const composerEl = (cls: string) => <CommentComposer ref={composer} post={post} avatar={false} className={cls} />
  const isReel = post.kind === 'reel'
  if (modal)
    return (
      <div className="flex max-h-[calc(100vh-48px)] overflow-hidden rounded-r-[4px] bg-elev dark:bg-black">
        <div className={`flex items-center bg-black ${isReel ? 'w-[min(calc((100vh-48px)*.5625),45vw)]' : ''}`} style={!isReel ? { width: `min(calc((100vh - 48px) * ${Math.max(post.media[0].ratio, 0.8)}), calc(100vw - 64px - 405px - 72px))` } : undefined}>
          <PostMedia post={post} index={index} onIndex={setIndex} onDoubleTap={like} className="w-full" dotsOutside={false} />
        </div>
        <div className="flex w-[405px] shrink-0 flex-col max-xl:w-[335px]">
          {header}
          <div className="min-h-0 flex-1 overflow-y-auto">
            <CommentList post={post} author={author} withCaption onReply={(c, u) => composer.current?.replyTo(c, u)} />
          </div>
          {footer}
          {composerEl('border-t border-sep')}
        </div>
        {menu}
      </div>
    )
  return (
    <div className="mx-auto max-w-[935px] md:py-8">
      <TopBar title={post.kind === 'reel' ? 'Vibe' : 'Post'} />
      <div className="md:flex md:border md:border-line">
        <div className="md:hidden">{header}</div>
        <div className="flex items-center bg-black md:w-[60%]">
          <PostMedia post={post} index={index} onIndex={setIndex} onDoubleTap={like} className="w-full" dotsOutside={false} />
        </div>
        <div className="flex flex-col md:w-[40%]">
          <div className="hidden md:block">{header}</div>
          <div className="md:hidden">{footer}</div>
          <div className="min-h-0 flex-1 md:max-h-[480px] md:overflow-y-auto">
            <CommentList post={post} author={author} withCaption onReply={(c, u) => composer.current?.replyTo(c, u)} />
          </div>
          <div className="hidden md:block">{footer}</div>
          {composerEl('sticky bottom-[calc(48px_+_var(--sab))] z-10 border-t border-sep bg-bg md:static')}
        </div>
      </div>
      <MoreFrom author={author} exclude={post.id} />
      {menu}
    </div>
  )
}

function MoreFrom({ author, exclude }: { author: User; exclude: string }) {
  const { data = [] } = useQuery(() => postService.byUser(author.id, 'post'), [author.id])
  const list = data.filter((p) => p.id !== exclude).slice(0, 6)
  if (!list.length) return null
  return (
    <div className="mt-12 border-t border-line pt-12 max-md:mt-6 max-md:pt-6">
      <div className="mb-4 px-4 text-sm font-semibold text-fg-2 md:px-0">
        More posts from <Link to={`/${author.username}`} className="text-fg">{author.username}</Link>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {list.map((p) => (
          <Link key={p.id} to={`/p/${p.id}`} className="aspect-[3/4] overflow-hidden bg-skeleton">
            <Thumb media={p.media[0]} />
          </Link>
        ))}
      </div>
    </div>
  )
}

export default function PostPage() {
  const { post, author, loading } = usePost()
  if (loading && !post) return <div className="flex h-[60vh] items-center justify-center"><Spinner /></div>
  if (!post) return <NotFound />
  if (!author) return null
  return <PostDetail post={post} author={author} />
}

/** Desktop overlay version, rendered over the page you came from. */
export function PostModal() {
  const nav = useNavigate()
  const { post, author, loading } = usePost()
  return (
    <Modal open onClose={() => nav(-1)} className="mx-8">
      {loading && !post ? <Spinner /> : post && author ? <PostDetail post={post} author={author} modal /> : <div className="rounded-xl bg-elev p-8">This post isn't available.</div>}
    </Modal>
  )
}
