import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from './Icons'

/** Full-screen overlay + centered panel; Esc and backdrop click close it. */
export function Modal({
  open, onClose, children, className = '', closeButton = true, zIndex = 60,
}: { open: boolean; onClose: () => void; children: ReactNode; className?: string; closeButton?: boolean; zIndex?: number }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center bg-[rgba(0,0,0,.65)]"
          style={{ zIndex }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          {closeButton && (
            <button aria-label="Close" className="absolute top-3 right-3 p-2 text-white" onClick={onClose}>
              <CloseIcon size={22} />
            </button>
          )}
          <motion.div
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={className}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export interface MenuItem {
  label: string
  onClick?: () => void
  danger?: boolean
  bold?: boolean
}

/** Centered option list ("Report / Unstan / Go to post / Cancel"). */
export function ActionMenu({ open, onClose, items, title }: { open: boolean; onClose: () => void; items: MenuItem[]; title?: ReactNode }) {
  return (
    <Modal open={open} onClose={onClose} closeButton={false} zIndex={80} className="w-[min(400px,calc(100vw-40px))] overflow-hidden rounded-xl bg-elev text-center">
      {title && <div className="border-b border-sep px-8 py-6">{title}</div>}
      {[...items, { label: 'Cancel' } as MenuItem].map((it, i) => (
        <button
          key={i}
          className={`block min-h-12 w-full border-sep px-2 py-1 text-sm active:bg-hover ${i ? 'border-t' : ''} ${it.danger ? 'font-bold text-like' : it.bold ? 'font-bold text-primary' : ''}`}
          onClick={() => {
            onClose()
            it.onClick?.()
          }}
        >
          {it.label}
        </button>
      ))}
    </Modal>
  )
}

/** Bottom sheet on mobile, centered card on desktop (comments on vibes, share, lists). */
export function Sheet({ open, onClose, children, title, height = '70vh' }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode; height?: string }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 md:items-center md:bg-[rgba(0,0,0,.65)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            className="flex w-full flex-col overflow-hidden rounded-t-2xl bg-elev md:max-h-[min(70vh,520px)] md:w-[400px] md:rounded-xl"
            style={{ height }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
          >
            <div className="flex shrink-0 flex-col items-center border-b border-sep pt-2 pb-3 md:pt-3">
              <span className="mb-3 h-1 w-10 rounded-full bg-fg-3 md:hidden" />
              {title && <div className="text-base font-bold">{title}</div>}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pb-safe">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
