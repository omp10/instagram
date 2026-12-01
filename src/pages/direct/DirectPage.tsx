import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Inbox } from '../../components/direct/Inbox'
import { NewMessage, NewMessageModal } from '../../components/direct/NewMessage'
import { useIsDesktop } from '../../components/direct/shared'
import { ThreadView } from '../../components/direct/ThreadView'
import { Button } from '../../components/ui/Buttons'
import { MessagesIcon } from '../../components/ui/Icons'

export default function DirectPage() {
  const { threadId } = useParams()
  const { pathname } = useLocation()
  const nav = useNavigate()
  const desktop = useIsDesktop()
  const isNew = pathname.startsWith('/direct/new')

  if (!desktop) {
    if (isNew)
      return (
        <div className="flex h-[calc(100dvh_-_var(--sat))] flex-col pb-safe">
          <NewMessage page onClose={() => (history.length > 1 ? nav(-1) : nav('/direct/inbox'))} />
        </div>
      )
    if (threadId)
      return (
        <div className="flex h-[calc(100dvh_-_var(--sat))] flex-col pb-safe">
          <ThreadView threadId={threadId} />
        </div>
      )
    return (
      <div className="flex h-[calc(100dvh_-_48px_-_var(--sat)_-_var(--sab))] flex-col">
        <Inbox />
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100dvh_-_var(--sat))]">
      <aside className="flex w-[320px] shrink-0 flex-col border-r border-line lg:w-[397px]">
        <Inbox activeId={threadId} />
      </aside>
      <section className="min-w-0 flex-1">
        {threadId ? (
          <ThreadView threadId={threadId} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <span className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-fg">
              <MessagesIcon size={48} strokeWidth={1.5} />
            </span>
            <h2 className="mt-4 text-xl">Your messages</h2>
            <p className="mt-1 text-sm text-fg-2">Send a message to start a chat.</p>
            <Button className="mt-4" onClick={() => nav('/direct/new')}>
              Send message
            </Button>
          </div>
        )}
      </section>
      <NewMessageModal open={isNew} onClose={() => nav('/direct/inbox')} />
    </div>
  )
}
