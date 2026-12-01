import { Smile } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '../../hooks/useQuery'
import { ago } from '../../lib/time'
import { commentService, postService, storyService, userService } from '../../services'
import type { Comment, Post } from '../../services/types'
import { useMe } from '../../store/auth'
import { Avatar } from '../ui/Avatar'
import { FollowButton } from '../ui/Buttons'
import { MoreIcon } from '../ui/Icons'
import { Verified } from '../ui/Verified'
import { ActionBar, LikesLine, useOpenPost, usePostMenu } from './actions'
import { Caption } from './Caption'
import { Dots, PostMedia } from './PostMedia'

/** A feed post. Desktop: 470px column with rounded bordered media. Mobile: edge-to-edge. */
export function PostCard({ post }: { post: Post }) {
  const me = useMe()
  const { data: author } = useQuery(() => userService.get(post.authorId), [post.authorId], ['users'])
  const { data: story } = useQuery(() => storyService.byUser(post.authorId), [post.authorId], ['stories'])
  const [index, setIndex] = useState(0)
  const [mine, setMine] = useState<Comment[]>([])
  const [text, setText] = useState('')
  const openPost = useOpenPost()
  const { open: openMenu, menu } = usePostMenu(post, author ?? undefined)
  if (!author) return <PostSkeleton />
  const ring = story ? (story.items.every((i) => i.viewers.includes(me.id)) ? 'seen' : 'unseen') : 'none'
  const showFollow = author.id !== me.id && !me.following.includes(author.id)

  const submit = async () => {
    if (!text.trim()) return
    const c = await commentService.add({ postId: post.id, authorId: me.id, text: text.trim() })
    setMine((m) => [...m, c])
    setText('')
  }

  return (
    <article className="border-sep pb-4 md:mb-5 md:border-b md:pb-5">
      <header className="flex items-center gap-3 px-3 pt-0 pb-2.5 md:px-1 md:pb-3">
        <Link to={ring !== 'none' ? `/stories/${author.username}` : `/${author.username}`} className="shrink-0">
          <Avatar src={author.avatar} size={32} ring={ring} />
        </Link>
        <div className="min-w-0 flex-1 leading-[18px]">
          <div className="flex items-center gap-1 text-sm">
            <Link to={`/${author.username}`} className="truncate font-semibold hover:text-fg-2">{author.username}</Link>
            {author.verified && <Verified />}
            <span className="text-fg-2">•</span>
            <time className="shrink-0 text-fg-2" title={new Date(post.createdAt).toLocaleString()}>{ago(post.createdAt)}</time>
            {showFollow && (
              <>
                <span className="text-fg-2">•</span>
                <FollowButton user={author} variant="link" className="!text-sm" />
              </>
            )}
          </div>
          {(post.location || post.audio) && (
            <div className="truncate text-xs">{post.kind === 'reel' ? `♫ ${post.audio}` : post.location}</div>
          )}
        </div>
        <button aria-label="More options" className="-mr-1 p-1 hover:text-fg-2" onClick={openMenu}>
          <MoreIcon />
        </button>
      </header>

      <PostMedia
        post={post}
        index={index}
        onIndex={setIndex}
        onDoubleTap={() => !post.likes.includes(me.id) && postService.toggleLike(post.id, me.id)}
        className="md:overflow-hidden md:rounded-[4px] md:border md:border-sep"
      />

      <div className="px-3 md:px-0">
        <div className="relative">
          <ActionBar post={post} onComment={() => openPost(post)} className="h-[46px] pt-1" />
          <Dots n={post.media.length} index={index} className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2" />
        </div>
        <LikesLine post={post} className="mb-2" />
        {post.caption && <Caption author={author} text={post.caption} />}
        {post.commentCount > 0 && !post.commentsOff && (
          <button className="mt-2 block text-sm text-fg-2" onClick={() => openPost(post)}>
            View {post.commentCount === 1 ? '1 comment' : `all ${post.commentCount} comments`}
          </button>
        )}
        {mine.map((c) => (
          <div key={c.id} className="mt-1 text-sm">
            <span className="mr-1 font-semibold">{me.username}</span>
            {c.text}
          </div>
        ))}
        {!post.commentsOff && (
          <div className="mt-2 hidden items-center gap-2 md:flex">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="Add a comment…"
              className="h-[18px] flex-1 text-sm"
              aria-label="Add a comment"
            />
            {text.trim() && (
              <button className="text-sm font-semibold text-primary hover:text-link" onClick={submit}>Post</button>
            )}
            <Smile size={13} className="text-fg-2" />
          </div>
        )}
      </div>
      {menu}
    </article>
  )
}

export function PostSkeleton() {
  return (
    <div className="pb-4 md:mb-5">
      <div className="flex items-center gap-3 px-3 pb-3 md:px-1">
        <span className="skeleton h-8 w-8 rounded-full" />
        <span className="skeleton h-3 w-32 rounded" />
      </div>
      <div className="skeleton aspect-[4/5] w-full md:rounded" />
      <div className="mt-3 space-y-2 px-3 md:px-0">
        <span className="skeleton block h-3 w-24 rounded" />
        <span className="skeleton block h-3 w-64 rounded" />
      </div>
    </div>
  )
}
