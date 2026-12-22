import { motion } from 'framer-motion'
import mark from '../assets/mark.svg'
import site from '../data/site'

export default function Loader() {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-mist text-slate-900 dark:bg-ink dark:text-white"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      role="status"
      aria-live="polite"
    >
      <img src={mark} alt="" className="h-16 w-16" />
      <p className="mt-6 font-display text-2xl">{site.name}</p>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Loading portfolio</p>
      <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10" aria-hidden="true">
        <div className="loader-bar h-full w-1/2 rounded-full bg-gradient-to-r from-gold-700 to-gold-300" />
      </div>
    </motion.div>
  )
}
