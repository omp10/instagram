import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '../../hooks/useQuery'
import { messageService, userService } from '../../services'
import type { User } from '../../services/types'
import { useMe } from '../../store/auth'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Buttons'
import { BackIcon, CloseIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { Spinner } from '../ui/Spinner'
import { Verified } from '../ui/Verified'

/** "New message": To: search, selectable users, Chat → findOrCreate. */
export function NewMessage({ onClose, page }: { onClose: () => void; page?: boolean }) {
  const me = useMe()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<User | null>(null)
  const [busy, setBusy] = useState(false)
  const { data: all } = useQuery(() => userService.all(), [], ['users'])
  const query = q.trim().toLowerCase()
  const others = (all ?? []).filter((u) => u.id !== me.id)
  const list = query
    ? others.filter((u) => u.username.toLowerCase().includes(query) || u.fullName.toLowerCase().includes(query))
    : [...others].sort((a, b) => Number(me.following.includes(b.id)) - Number(me.following.includes(a.id))).slice(0, 20)

  const chat = async () => {
    if (!sel || busy) return
    setBusy(true)
    const t = await messageService.findOrCreate(me.id, sel.id)
    nav(`/direct/t/${t.id}`, { replace: page })
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-elev">
      <header className="grid h-11 shrink-0 grid-cols-[48px_1fr_48px] items-center border-b border-sep px-2 md:h-[42px]">
        <div>
          {page && (
            <button type="button" aria-label="Back" className="p-2" onClick={onClose}>
              <BackIcon />
            </button>
          )}
        </div>
        <h1 className="text-center text-base font-bold">New message</h1>
        <div className="flex justify-end">
          {!page && (
            <button type="button" aria-label="Close" className="p-2" onClick={onClose}>
              <CloseIcon size={18} />
            </button>
          )}
        </div>
      </header>
      <div className="flex shrink-0 items-center gap-3 border-b border-sep px-4 py-1.5">
        <span className="text-base font-semibold">To:</span>
        <div className="flex min-h-[30px] flex-1 flex-wrap items-center gap-2">
          {sel && (
            <button
              type="button"
              className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary"
              onClick={() => setSel(null)}
            >
              {sel.username} ✕
            </button>
          )}
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search..."
            aria-label="Search people"
            className="h-[30px] min-w-[120px] flex-1 text-sm"
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!query && <div className="px-4 pt-3 pb-1 text-sm font-semibold">Suggested</div>}
        {!all ? (
          <div className="flex justify-center py-8">
            <Spinner size={24} />
          </div>
        ) : list.length === 0 ? (
          <div className="px-4 py-4 text-sm text-fg-2">No account found.</div>
        ) : (
          list.map((u) => {
            const on = sel?.id === u.id
            return (
              <button
                type="button"
                key={u.id}
                onClick={() => setSel(on ? null : u)}
                className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-hover"
              >
                <Avatar src={u.avatar} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{u.fullName}</div>
                  <div className="flex items-center gap-1 text-sm text-fg-2">
                    <span className="truncate">{u.username}</span>
                    {u.verified && <Verified />}
                  </div>
                </div>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-primary bg-primary' : 'border-fg'}`}
                  aria-checked={on}
                  role="checkbox"
                >
                  {on && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m4 12 5 5L20 6" />
                    </svg>
                  )}
                </span>
              </button>
            )
          })
        )}
      </div>
      <div className="shrink-0 p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
        <Button className="h-11 w-full" disabled={!sel || busy} onClick={chat}>
          Chat
        </Button>
      </div>
    </div>
  )
}

export function NewMessageModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} closeButton={false} className="h-[min(70vh,600px)] w-[min(548px,calc(100vw-40px))] overflow-hidden rounded-xl">
      <NewMessage onClose={onClose} />
    </Modal>
  )
}
