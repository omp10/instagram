import { lazy, Suspense } from 'react'
import { useUI } from '../../store/ui'

const CreateModal = lazy(() => import('../../pages/create/CreateModal'))

/** Mounts the Create flow (modal on desktop, full screen on mobile) when opened from nav. */
export function CreateModalHost() {
  const open = useUI((s) => s.createOpen)
  const setOpen = useUI((s) => s.setCreateOpen)
  if (!open) return null
  return (
    <Suspense fallback={null}>
      <CreateModal onClose={() => setOpen(false)} />
    </Suspense>
  )
}
