import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, RotateCcw, Sparkles, X } from 'lucide-react';

export default function HeartfeltMessageCard({
  isOpen,
  onClose,
  onViewRose,
  onViewLilies,
  onReplay,
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#2C163E]/35 px-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', damping: 24, stiffness: 250 }}
            className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-white/75 bg-gradient-to-br from-[#FFF5FA]/90 via-[#F5E6FF]/86 to-[#E6F2FF]/88 p-7 text-center shadow-[0_24px_70px_rgba(244,63,128,0.28)] backdrop-blur-xl"
          >
            {/* Vibrant iridescent glow orbs inside the translucent glass card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-14 -top-14 h-40 w-40 rounded-full bg-[#FF6FAE]/30 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -right-12 h-44 w-44 rounded-full bg-[#60A5FA]/30 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/3 h-36 w-36 -translate-x-1/2 rounded-full bg-[#C084FC]/25 blur-2xl"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close birthday card"
              className="relative z-10 ml-auto flex rounded-full border border-white/70 bg-white/40 p-1.5 text-[#4A2B5F] backdrop-blur-md transition hover:bg-white/65"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative z-10 mx-auto mb-4 -mt-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/75 bg-gradient-to-br from-[#FF85B3]/45 via-[#C084FC]/40 to-[#60A5FA]/45 shadow-[0_8px_24px_rgba(192,132,252,0.3)] backdrop-blur-md">
              <Heart className="h-6 w-6 fill-[#EC4899] text-[#A21CAF]" />
            </div>

            <p className="relative z-10 text-[11px] font-bold uppercase tracking-[0.28em] text-[#7E22CE]">
              Eighteen &amp; Unforgettable
            </p>

            <h2 className="font-display relative z-10 mt-2 bg-gradient-to-r from-[#8D366B] via-[#4D3B94] to-[#2371A6] bg-clip-text text-4xl font-semibold italic text-transparent">
              Happy 18th Birthday, Aalu ki Maa ✨
            </h2>

            <div className="relative z-10 mx-auto my-4 h-[2px] w-24 rounded-full bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0]" />

            <p className="relative z-10 text-sm font-medium leading-relaxed text-[#2B1F54]">
              We may not be talking right now, and that&rsquo;s okay—I just wanted to drop this little
              corner of the internet to wish you a genuinely wonderful 18th. May this new chapter
              bring you peace, big wins, and every single wish you just blew out.
            </p>

            <p className="font-display relative z-10 mt-4 text-xl font-semibold italic text-[#7B357A]">
              Cheering for you from afar 🤍💜
            </p>

            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onReplay}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/75 bg-white/45 px-4 py-3 text-xs font-semibold text-[#2B1F54] backdrop-blur-md transition hover:bg-white/70"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#7562C2]" />
                <span>Replay Surprise</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] px-4 py-3 text-xs font-bold text-white shadow-[0_10px_25px_rgba(117,98,194,0.38)] transition hover:opacity-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Admire Cake</span>
              </button>
              {onViewLilies && (
                <button
                  type="button"
                  onClick={onViewLilies}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-purple-200/75 bg-gradient-to-r from-violet-500/85 via-fuchsia-500/85 to-amber-400/85 px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_22px_rgba(168,85,247,0.35)] backdrop-blur-md transition hover:opacity-95"
                >
                  <span>Watch Lilies &amp; Fireworks 🤍🎆</span>
                </button>
              )}
              {onViewRose && (
                <button
                  type="button"
                  onClick={onViewRose}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-pink-200/70 bg-gradient-to-r from-rose-500/80 to-pink-500/80 px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_22px_rgba(244,63,94,0.35)] backdrop-blur-md transition hover:opacity-95"
                >
                  <span>Watch Full Blooming Rose 🌹</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
