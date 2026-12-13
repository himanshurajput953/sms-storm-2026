import { motion } from 'framer-motion';

export function CyberBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Base grid */}
      <div className="cyber-grid-bg absolute inset-0 opacity-70 dark:opacity-100" />

      {/* Neon Cyan Radial Glow */}
      <motion.div
        animate={{
          x: [0, 35, -20, 0],
          y: [0, -25, 20, 0],
          scale: [1, 1.08, 0.96, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[110px] dark:bg-cyan-500/15"
      />

      {/* Neon Purple Radial Glow */}
      <motion.div
        animate={{
          x: [0, -40, 25, 0],
          y: [0, 30, -20, 0],
          scale: [1, 0.94, 1.1, 1],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-32 -right-24 h-[460px] w-[460px] rounded-full bg-purple-600/15 blur-[120px] dark:bg-purple-600/20"
      />

      {/* Center Electric Blue Ambient */}
      <div className="absolute left-1/2 top-1/3 h-[340px] w-[540px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[130px]" />

      {/* Subtle scanline sweep in dark mode */}
      <div className="cyber-scanline hidden h-[2px] w-full bg-gradient-to-r from-transparent via-cyan-400/15 to-transparent dark:block" />
    </div>
  );
}
