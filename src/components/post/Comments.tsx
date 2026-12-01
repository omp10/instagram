import { X } from 'lucide-react'
import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { T } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { ago } from '../../lib/time'
import { commentService, userService } from '../../services'
import type { Comment, Post, User } from '../../services/types'
import { useMe } from '../../store/auth'
import { Avatar } from '../ui/Avatar'
import { HeartIcon } from '../ui/Icons'
import { ActionMenu } from '../ui/Modal'
import { Spinner } from '../ui/Spinner'
import { Verified } from '../ui/Verified'
import { RichText } from './Caption'

export interface ComposerHandle {
  replyTo: (c: Comment, author: User) => void
  focus: () => void
}

/** Top-level comments with collapsible replies. Caption shown first when `withCaption`. */
export function CommentList({ post, author, withCaption, onReply }: { post: Post; author?: User; withCaption?: boolean; onReply: (c: Comment, u: User) => void }) {
  const { data: comments, loading } = useQuery(() => commentService.list(post.id), [post.id], ['comments'])
  const { data: users = [] } = useQuery(() => userService.all(), [], ['users'])
  const byId = (id: string) => users.find((u) => u.id === id)
  const top = (comments ?? []).filter((c) => !c.parentId)
  return (
    <div className="space-y-4 px-4 py-4">
      {withCaption && author && post.caption && (
        <div className="flex gap-3">
          <Link to={`/${author.username}`} className="shrink-0"><Avatar src={author.avatar} size={32} /></Link>
          <div className="min-w-0 flex-1 text-sm">
            <Link to={`/${author.username}`} className="mr-1 inline-flex items-center gap-1 font-semibold">
              {author.username}
              {author.verified && <Verified />}
            </Link>
            <span className="whitespace-pre-line"><RichText text={post.caption} /></span>
            <div className="mt-2 text-xs text-fg-2">{ago(post.createdAt)}</div>
          </div>
        </div>
      )}
      {loading && !comments && <div className="flex justify-center py-6"><Spinner size={24} /></div>}
      {comments && !top.length && !withCaption && (
        <div className="py-16 text-center">
          <div className="text-2xl font-bold">No comments yet.</div>
          <div className="mt-2 text-sm text-fg-2">Start the conversation.</div>
        </div>
      )}
      {comments && !top.length && withCaption && (
        <div className="py-16 text-center">
          <div className="text-2xl font-bold">No comments yet.</div>
          <div className="mt-2 text-sm">Start the conversation.</div>
        </div>
      )}
      {top.map((c) => (
        <CommentItem key={c.id} c={c} author={byId(c.authorId)} replies={(comments ?? []).filter((r) => r.parentId === c.id)} byId={byId} onReply={onReply} postAuthorId={post.authorId} />
      ))}
    </div>
  )
}

function CommentItem({
  c, author, replies, byId, onReply, postAuthorId, isReply,
}: { c: Comment; author?: User; replies: Comment[]; byId: (id: string) => User | undefined; onReply: (c: Comment, u: User) => void; postAuthorId: string; isReply?: boolean }) {
  const me = useMe()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  if (!author) return null
  const liked = c.likes.includes(me.id)
  const canDelete = c.authorId === me.id || postAuthorId === me.id
  return (
    <div>
      <div className="group flex gap-3">
        <Link to={`/${author.username}`} className="shrink-0"><Avatar src={author.avatar} size={isReply ? 24 : 32} /></Link>
        <div className="min-w-0 flex-1">
          <div className="text-sm leading-[18px] break-words">
            <Link to={`/${author.username}`} className="mr-1 inline-flex items-center gap-1 font-semibold">
              {author.username}
              {author.verified && <Verified />}
            </Link>
            <RichText text={c.text} />
          </div>
          <div className="mt-1.5 flex items-center gap-3 text-xs text-fg-2">
            <span>{ago(c.createdAt)}</span>
            {c.likes.length > 0 && <span className="font-semibold">{T.likes(c.likes.length)}</span>}
            <button className="font-semibold" onClick={() => onReply(c.parentId ? { ...c, id: c.parentId } : c, author)}>Reply</button>
            {canDelete && (
              <button aria-label="Comment options" className="opacity-0 group-hover:opacity-100 max-md:opacity-100" onClick={() => setMenu(true)}>•••</button>
            )}
          </div>
        </div>
        <button aria-label={liked ? T.unlike : T.like} className={`mt-1 shrink-0 self-start ${liked ? 'text-like' : 'text-fg-2 hover:text-fg'}`} onClick={() => commentService.toggleLike(c.id, me.id)}>
          <HeartIcon size={12} filled={liked} />
        </button>
      </div>
      {replies.length > 0 && (
        <div className="mt-3 ml-11">
          <button className="flex items-center gap-4 text-xs font-semibold text-fg-2" onClick={() => setOpen((o) => !o)}>
            <span className="h-px w-6 bg-fg-2" />
            {open ? 'Hide replies' : `View replies (${replies.length})`}
          </button>
          {open && (
            <div className="mt-3 space-y-3">
              {replies.map((r) => (
                <CommentItem key={r.id} c={r} author={byId(r.authorId)} replies={[]} byId={byId} onReply={onReply} postAuthorId={postAuthorId} isReply />
              ))}
            </div>
          )}
        </div>
      )}
      <ActionMenu open={menu} onClose={() => setMenu(false)} items={[{ label: 'Delete', danger: true, onClick: () => commentService.remove(c.id) }]} />
    </div>
  )
}

/** Comment input with reply state and quick emoji row (mobile). */
export const CommentComposer = forwardRef<ComposerHandle, { post: Post; className?: string; showEmojis?: boolean; avatar?: boolean }>(
  function CommentComposer({ post, className = '', showEmojis, avatar = true }, ref) {
    const me = useMe()
    const [text, setText] = useState('')
    const [reply, setReply] = useState<{ c: Comment; u: User } | null>(null)
    const [busy, setBusy] = useState(false)
    const input = useRef<HTMLInputElement>(null)
    useImperativeHandle(ref, () => ({
      replyTo: (c, u) => {
        setReply({ c, u })
        setText(`@${u.username} `)
        input.current?.focus()
      },
      focus: () => input.current?.focus(),
    }))
    if (post.commentsOff) return <div className={`px-4 py-4 text-center text-sm text-fg-2 ${className}`}>Commenting has been turned off.</div>
    const submit = async () => {
      if (!text.trim() || busy) return
      setBusy(true)
      await commentService.add({ postId: post.id, authorId: me.id, text: text.trim(), parentId: reply?.c.id })
      setText('')
      setReply(null)
      setBusy(false)
    }
    return (
      <div className={className}>
        {reply && (
          <div className="flex items-center justify-between bg-btn px-4 py-2.5 text-xs text-fg-2">
            Replying to {reply.u.username}
            <button aria-label="Cancel reply" onClick={() => { setReply(null); setText('') }}><X size={14} /></button>
          </div>
        )}
        {showEmojis && (
          <div className="flex justify-between px-4 pt-2.5 text-2xl">
            {['❤️', '🙌', '🔥', '👏', '😢', '😍', '😮', '😂'].map((e) => (
              <button key={e} onClick={() => setText((t) => t + e)}>{e}</button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-3 px-4 py-2.5">
          {avatar && <Avatar src={me.avatar} size={32} />}
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder={`Add a comment${avatar ? ` for ${''}` : ''}…`.replace(' for …', '…')}
            className="h-9 min-w-0 flex-1 text-sm"
            aria-label="Add a comment"
          />
          <button disabled={!text.trim() || busy} onClick={submit} className="text-sm font-semibold text-primary hover:text-link disabled:opacity-40">
            Post
          </button>
        </div>
      </div>
    )
  },
)
