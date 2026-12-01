import { motion } from 'framer-motion'
import { Image as ImageIcon, Info, Mic, Phone, Smile, Video as VideoIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BRAND } from '../../constants/brand'
import { useQuery } from '../../hooks/useQuery'
import { mediaService, messageService, postService, userService } from '../../services'
import type { ID, Message, User } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'
import { useOpenPost } from '../post/actions'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Buttons'
import { BackIcon, HeartIcon } from '../ui/Icons'
import { Img, Thumb } from '../ui/Media'
import { Spinner } from '../ui/Spinner'
import { Verified } from '../ui/Verified'
import { stamp } from './shared'

const HOUR = 3_600_000
const R = 22 // bubble radius
const r = 4 // joined-corner radius

export function ThreadView({ threadId }: { threadId: ID }) {
  const me = useMe()
  const nav = useNavigate()
  const showToast = useUI((s) => s.showToast)
  const { data: threadData, loading: tLoading } = useQuery(() => messageService.thread(threadId), [threadId], ['messages'])
  const { data: msgData } = useQuery(() => messageService.messages(threadId), [threadId], ['messages'])
  const thread = threadData?.id === threadId ? threadData : undefined
  const messages = (msgData ?? []).filter((m) => m.threadId === threadId)
  const otherId = thread?.participantIds.find((p) => p !== me.id)
  const { data: otherData } = useQuery(() => (otherId ? userService.get(otherId) : Promise.resolve(null)), [otherId], ['users'])
  const other = otherData && otherData.id === otherId ? otherData : undefined

  const [typing, setTyping] = useState<ID | null>(null)
  useEffect(() => {
    setTyping(null)
    return messageService.onTyping(threadId, setTyping)
  }, [threadId])

  const last = messages.at(-1)
  const lastId = last?.id
  useEffect(() => {
    if (lastId) messageService.markSeen(threadId, me.id)
  }, [threadId, lastId, me.id])

  // keep scrolled to the bottom while the user is there
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const toBottom = () => {
    const el = scroller.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }
  useLayoutEffect(() => {
    stick.current = true
    toBottom()
  }, [threadId])
  useLayoutEffect(toBottom, [lastId, typing, messages.length, !!other])

  if (!tLoading && !thread && threadData !== undefined)
    return <div className="flex h-full items-center justify-center text-sm text-fg-2">This chat doesn’t exist.</div>

  const call = () => showToast('Calls aren’t available yet')
  const seen = !!last && last.senderId === me.id && !!otherId && thread?.seen[otherId] === last.id

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* header */}
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-2 md:h-[75px] md:gap-3 md:px-4">
        <button type="button" aria-label="Back" className="p-1 md:hidden" onClick={() => nav('/direct/inbox')}>
          <BackIcon />
        </button>
        {other ? (
          <Link to={`/${other.username}`} className="flex min-w-0 flex-1 items-center gap-2.5 md:gap-3">
            <span className="md:hidden"><Avatar src={other.avatar} size={24} /></span>
            <span className="hidden md:block"><Avatar src={other.avatar} size={44} /></span>
            <span className="min-w-0 leading-tight">
              <span className="flex items-center gap-1 text-base font-semibold">
                <span className="truncate">{other.fullName || other.username}</span>
                {other.verified && <Verified />}
              </span>
              <span className="block truncate text-xs text-fg-2">{other.username}</span>
            </span>
          </Link>
        ) : (
          <div className="flex-1" />
        )}
        <div className="flex items-center gap-1 md:gap-3">
          <button type="button" aria-label="Audio call" className="p-2" onClick={call}><Phone size={24} strokeWidth={1.75} /></button>
          <button type="button" aria-label="Video call" className="p-2" onClick={call}><VideoIcon size={26} strokeWidth={1.75} /></button>
          <button type="button" aria-label="Conversation information" className="hidden p-2 md:block" onClick={() => other && nav(`/${other.username}`)}><Info size={24} strokeWidth={1.75} /></button>
        </div>
      </header>

      {/* messages */}
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
        }}
        className="min-h-0 flex-1 overflow-y-auto px-4 pb-2"
      >
        {other && (
          <div className="flex flex-col items-center py-8">
            <Avatar src={other.avatar} size={96} />
            <div className="mt-3 flex items-center gap-1 text-xl font-semibold">
              {other.fullName || other.username}
              {other.verified && <Verified size={14} />}
            </div>
            <div className="text-sm text-fg-2">
              {other.username} · {BRAND.name}
            </div>
            <Link to={`/${other.username}`} className="mt-4">
              <Button variant="secondary">View profile</Button>
            </Link>
          </div>
        )}
        {!msgData && (
          <div className="flex justify-center py-6">
            <Spinner size={24} />
          </div>
        )}
        {messages.map((m, i) => {
          const prev = messages[i - 1]
          const next = messages[i + 1]
          const showStamp = !prev || m.createdAt - prev.createdAt > HOUR
          const first = showStamp || prev.senderId !== m.senderId
          const lastInGroup = !next || next.senderId !== m.senderId || next.createdAt - m.createdAt > HOUR
          return (
            <div key={m.id}>
              {showStamp && <div className="py-4 text-center text-xs font-medium text-fg-2">{stamp(m.createdAt)}</div>}
              <Bubble
                m={m}
                mine={m.senderId === me.id}
                meId={me.id}
                other={other}
                first={first}
                last={lastInGroup}
                onMedia={toBottom}
              />
              {seen && m.id === lastId && <div className="mt-1 pr-1 text-right text-xs text-fg-2">Seen</div>}
            </div>
          )
        })}
        {typing && typing !== me.id && (
          <div className="mt-2 flex items-end gap-2">
            <Avatar src={other?.avatar} size={28} />
            <div className="flex h-[38px] items-center gap-1 rounded-[22px] bg-btn px-4">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-2 w-2 rounded-full bg-fg-2"
                  animate={{ opacity: [0.35, 1, 0.35], y: [0, -2, 0] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {thread && <Composer threadId={threadId} />}
    </div>
  )
}

function Bubble({
  m, mine, meId, other, first, last, onMedia,
}: { m: Message; mine: boolean; meId: ID; other?: User; first: boolean; last: boolean; onMedia: () => void }) {
  const likes = m.likes ?? []
  // own bubbles join on the right, others' on the left
  const join = (top: boolean, bottom: boolean) => {
    const t = top ? R : r
    const b = bottom ? R : r
    return mine ? `${R}px ${t}px ${b}px ${R}px` : `${t}px ${R}px ${R}px ${b}px`
  }
  const radius = join(first, last)
  const like = () => messageService.toggleMessageLike(m.id, meId)

  let body: React.ReactNode
  if (m.heart) body = <span className="block px-1 text-[44px] leading-[52px]">❤️</span>
  else if (m.image)
    body = (
      <div className="max-w-[240px] overflow-hidden border border-line" style={{ borderRadius: 18 }}>
        <Img src={m.image} onLoad={onMedia} className="block max-h-[360px] w-full object-cover" alt="" />
      </div>
    )
  else if (m.postId) body = <SharedPost postId={m.postId} />
  else
    body = (
      <div
        className={`px-3 py-2 text-[15px] leading-5 break-words whitespace-pre-wrap ${mine ? 'bg-primary text-white' : 'bg-btn text-fg'}`}
        style={{ borderRadius: radius }}
      >
        {m.text}
      </div>
    )

  return (
    <div className={`flex items-end gap-2 ${first ? 'mt-2' : 'mt-0.5'} ${mine ? 'justify-end' : ''}`}>
      {!mine && <span className="w-7 shrink-0">{last && <Avatar src={other?.avatar} size={28} />}</span>}
      <div className={`flex max-w-[70%] min-w-0 flex-col ${mine ? 'items-end' : 'items-start'}`}>
        <div
          className="cursor-default"
          onMouseDown={(e) => e.detail > 1 && e.preventDefault()}
          onDoubleClick={like}
        >
          {body}
        </div>
        {likes.length > 0 && (
          <button
            type="button"
            onClick={like}
            className={`relative z-10 -mt-1.5 flex items-center gap-0.5 rounded-full border-2 border-bg bg-btn px-1.5 text-[11px] leading-4 ${mine ? 'mr-2' : 'ml-2'}`}
            aria-label="Message slays"
          >
            ❤️{likes.length > 1 && <span className="text-fg-2">{likes.length}</span>}
          </button>
        )}
      </div>
    </div>
  )
}

function SharedPost({ postId }: { postId: ID }) {
  const open = useOpenPost()
  const { data } = useQuery(async () => {
    const post = await postService.get(postId)
    const author = post ? await userService.get(post.authorId) : null
    return { post, author }
  }, [postId])
  if (!data) return <div className="skeleton h-[300px] w-[234px]" style={{ borderRadius: 18 }} />
  const { post, author } = data
  if (!post)
    return (
      <div className="w-[234px] bg-btn px-3 py-3 text-sm text-fg-2" style={{ borderRadius: 18 }}>
        Post unavailable
      </div>
    )
  return (
    <button type="button" onClick={() => open(post)} className="block w-[234px] overflow-hidden bg-btn text-left" style={{ borderRadius: 18 }}>
      <div className="flex items-center gap-2 px-3 py-2">
        <Avatar src={author?.avatar} size={32} />
        <span className="truncate text-sm font-semibold">{author?.username}</span>
      </div>
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-skeleton">
        {post.media[0] && <div className="absolute inset-0"><Thumb media={post.media[0]} /></div>}
      </div>
      {post.caption && (
        <div className="line-clamp-2 px-3 py-2 text-sm">
          <span className="font-semibold">{author?.username}</span> {post.caption}
        </div>
      )}
    </button>
  )
}

const EMOJIS = ['😂', '😍', '😮', '😢', '🔥', '👏', '🙌', '❤️', '😊', '🥹', '💯', '✨']

function Composer({ threadId }: { threadId: ID }) {
  const me = useMe()
  const showToast = useUI((s) => s.showToast)
  const [text, setText] = useState('')
  const [emoji, setEmoji] = useState(false)
  const [uploading, setUploading] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setText('')
    setEmoji(false)
  }, [threadId])

  const send = (extra: Partial<Message>) => messageService.send({ threadId, senderId: me.id, ...extra })
  const sendText = () => {
    const t = text.trim()
    if (!t) return
    setText('')
    setEmoji(false)
    send({ text: t })
  }
  const onFile = async (f: File | undefined) => {
    if (!f) return
    setUploading(true)
    try {
      const image = await mediaService.put(f)
      await send({ image })
    } finally {
      setUploading(false)
      if (file.current) file.current.value = ''
    }
  }

  return (
    <div className="relative shrink-0 px-4 pt-1 pb-[max(16px,env(safe-area-inset-bottom))]">
      {emoji && (
        <div className="absolute bottom-full left-4 mb-1 grid grid-cols-6 gap-1 rounded-xl bg-elev p-2 shadow-[0_4px_12px_rgba(0,0,0,.15)]">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-2xl hover:bg-hover"
              onClick={() => {
                setText((t) => t + e)
                input.current?.focus()
              }}
            >
              {e}
            </button>
          ))}
        </div>
      )}
      <div className="flex min-h-11 items-center gap-1 rounded-full border border-line pr-4 pl-3">
        <button type="button" aria-label="Emoji" className="p-1" onClick={() => setEmoji((o) => !o)}>
          <Smile size={24} strokeWidth={1.75} />
        </button>
        <input
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              sendText()
            }
          }}
          placeholder="Message..."
          aria-label="Message"
          className="h-10 min-w-0 flex-1 px-2 text-base md:text-sm"
        />
        {text.trim() ? (
          <button type="button" className="text-sm font-semibold text-primary hover:text-link" onClick={sendText}>
            Send
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Voice clip" onClick={() => showToast('Voice messages aren’t available yet')}>
              <Mic size={24} strokeWidth={1.75} />
            </button>
            <button type="button" aria-label="Add photo" disabled={uploading} onClick={() => file.current?.click()}>
              {uploading ? <Spinner size={22} /> : <ImageIcon size={24} strokeWidth={1.75} />}
            </button>
            <button type="button" aria-label="Send a heart" onClick={() => send({ heart: true })}>
              <HeartIcon size={24} />
            </button>
          </div>
        )}
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </div>
  )
}
