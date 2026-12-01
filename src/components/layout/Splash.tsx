import { motion } from 'framer-motion'
import { BRAND } from '../../constants/brand'
import { LogoMark } from '../ui/Logo'

/** Boot splash: logo pops in, sparkle glints, brand name fades in at the bottom. */
export function Splash() {
  return (
    <motion.div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-bg" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <motion.div
        initial={{ scale: 0.4, opacity: 0, rotate: -20 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      >
        <motion.div animate={{ scale: [1, 1.06, 1] }} transition={{ delay: 0.5, duration: 0.6 }}>
          <LogoMark size={80} />
        </motion.div>
      </motion.div>
      <motion.div className="absolute bottom-12 flex flex-col items-center gap-1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
        <span className="text-xs text-fg-2">from</span>
        <span className="brand-gradient bg-clip-text text-sm font-bold tracking-wide text-transparent">{BRAND.name.toUpperCase()}</span>
      </motion.div>
    </motion.div>
  )
}
