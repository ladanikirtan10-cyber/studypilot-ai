import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** A physical-feeling card that turns over in 3D. */
export function FlipCard({ flipped, onFlip, front, back, className }: { flipped: boolean; onFlip: () => void; front: ReactNode; back: ReactNode; className?: string }) {
  const face = 'absolute inset-0 flex flex-col rounded-xl border bg-white p-6 text-left shadow-lift [backface-visibility:hidden]'
  return (
    <button type="button" onClick={onFlip} className={cn('relative block w-full [perspective:1400px]', className)}>
      <motion.span
        className="absolute inset-0 block [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 170, damping: 22 }}
      >
        <span className={face} aria-hidden={flipped}>
          {front}
        </span>
        <span className={cn(face, '[transform:rotateY(180deg)] bg-gradient-to-br from-mint-soft to-white')} aria-hidden={!flipped}>
          {back}
        </span>
      </motion.span>
    </button>
  )
}
