import { SquarePen } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ago } from '../../lib/time'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'
import { Avatar } from '../ui/Avatar'
import { BackIcon, ChevronDown } from '../ui/Icons'
import { Spinner } from '../ui/Spinner'
import { previewOf, useInbox } from './shared'

/** Thread list: left pane on desktop, the whole page on mobile. */
export function Inbox({ activeId }: { activeId?: string }) {
  const me = useMe()
  const nav = useNavigate()
  const showToast = useUI((s) => s.showToast)
  const { data: rows } = useInbox(me.id)
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const list = (rows ?? []).filter(
    (r) => !query || r.other?.username.toLowerCase().includes(query) || r.other?.fullName.toLowerCase().includes(query),
  )

  const newBtn = (
    <button type="button" aria-label="New message" className="p-2 hover:opacity-60" onClick={() => nav('/direct/new')}>
      <SquarePen size={24} strokeWidth={1.75} />
    </button>
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* mobile top bar */}
      <header className="sticky top-[var(--sat)] z-30 grid h-11 grid-cols-[48px_1fr_48px] items-center bg-bg px-2 md:hidden">
        <button type="button" aria-label="Back" className="p-2" onClick={() => nav('/')}>
          <BackIcon />
        </button>
        <div className="flex items-center justify-center gap-1 text-base font-bold">
          <span className="truncate">{me.username}</span>
          <ChevronDown size={12} />
        </div>
        <div className="flex justify-end">{newBtn}</div>
      </header>

      {/* desktop header */}
      <div className="hidden items-center justify-between px-6 pt-9 pb-3 md:flex">
        <button type="button" className="flex items-center gap-1.5 text-xl font-bold">
          <span className="truncate">{me.username}</span>
          <ChevronDown size={14} />
        </button>
        {newBtn}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-4 pt-1 pb-2 md:hidden">
          <div className="flex h-9 items-center rounded-lg bg-btn px-3">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search"
              aria-label="Search messages"
              className="h-full w-full text-base"
            />
          </div>
        </div>

        {/* notes row */}
        <div className="flex gap-4 px-4 pt-4 pb-2 md:px-6">
          <button type="button" className="flex w-[84px] flex-col items-center" onClick={() => showToast('Notes are coming soon')}>
            <div className="relative pt-7">
              <span className="absolute top-0 left-1/2 z-10 max-w-[84px] -translate-x-1/2 truncate rounded-2xl bg-elev px-3 py-1.5 text-xs text-fg-2 shadow-[0_0_6px_rgba(0,0,0,.15)]">
                Note...
              </span>
              <Avatar src={me.avatar} size={74} />
            </div>
            <span className="mt-1 text-xs text-fg-2">Your note</span>
          </button>
        </div>

        <div className="flex items-center justify-between px-4 pt-2 pb-2.5 md:px-6">
          <span className="text-base font-bold">Messages</span>
          <button type="button" className="text-sm font-semibold text-fg-2 hover:text-fg" onClick={() => showToast('No message requests')}>
            Requests
          </button>
        </div>

        {!rows ? (
          <div className="flex justify-center py-8">
            <Spinner size={24} />
          </div>
        ) : list.length === 0 ? (
          <div className="py-10 text-center text-sm text-fg-2">{query ? 'No results.' : 'No messages yet.'}</div>
        ) : (
          list.map(({ thread, other, last, unread }) => (
            <Link
              key={thread.id}
              to={`/direct/t/${thread.id}`}
              className={`flex items-center gap-3 px-4 py-2 md:px-6 ${activeId === thread.id ? 'bg-hover' : 'hover:bg-hover'}`}
            >
              <Avatar src={other?.avatar} size={56} />
              <div className="min-w-0 flex-1">
                <div className={`truncate text-sm ${unread ? 'font-semibold' : ''}`}>{other?.fullName || other?.username}</div>
                <div className={`flex text-xs ${unread ? 'font-semibold text-fg' : 'text-fg-2'}`}>
                  {last ? (
                    <>
                      <span className="truncate">{previewOf(last, me.id, other?.id)}</span>
                      <span className="shrink-0 px-1">·</span>
                      <span className="shrink-0">{ago(last.createdAt)}</span>
                    </>
                  ) : (
                    <span className="truncate">{other?.username}</span>
                  )}
                </div>
              </div>
              {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
