import { AnimatePresence, motion } from 'framer-motion'
import { useUI } from '../../store/ui'

export function Toast() {
  const toast = useUI((s) => s.toast)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(64px_+_var(--sab))] z-[100] flex justify-center md:bottom-6">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            className="rounded-lg bg-[#262626] px-4 py-3 text-sm text-white shadow-lg dark:bg-[#f5f5f5] dark:text-black"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
