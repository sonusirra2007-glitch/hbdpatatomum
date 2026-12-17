import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Clock, Eye, Lock, Sparkles } from 'lucide-react';

// Target unlock: Start of 9th January 2027 (12:00:00 AM local time)
export const BIRTHDAY_UNLOCK_AT = new Date(2027, 0, 9, 0, 0, 0, 0).getTime();

function formatCountdown(ms) {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

export default function EnvelopeSealScreen({ onOpen }) {
  const [stage, setStage] = useState('idle'); // 'idle' | 'glowing_pop'
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [previewUnlocked, setPreviewUnlocked] = useState(false);
  const [lockedHint, setLockedHint] = useState(false);

  const remainingMs = Math.max(0, BIRTHDAY_UNLOCK_AT - nowMs);
  const isBirthdayReached = remainingMs <= 0;
  const isUnlocked = isBirthdayReached || previewUnlocked;
  const wasLockedRef = useRef(!isBirthdayReached);
  const autoWishedRef = useRef(false);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const triggerOpenCelebration = (isMidnightAutoWish = false) => {
    setStage((prev) => {
      if (prev !== 'idle') return prev;
      confetti({
        particleCount: isMidnightAutoWish ? 95 : 55,
        spread: isMidnightAutoWish ? 120 : 95,
        startVelocity: isMidnightAutoWish ? 38 : 32,
        origin: { x: 0.5, y: 0.5 },
        colors: ['#FBCFE8', '#C4B5FD', '#7DD3FC', '#FDE68A', '#FFFFFF'],
      });

      // Hold the glowing "Happy Birthday" pop-out moment, then glide into the cake page
      setTimeout(() => {
        onOpenRef.current();
      }, isMidnightAutoWish ? 1850 : 1150);

      return 'glowing_pop';
    });
  };

  useEffect(() => {
    const id = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= BIRTHDAY_UNLOCK_AT && wasLockedRef.current && !autoWishedRef.current) {
        autoWishedRef.current = true;
        wasLockedRef.current = false;
        triggerOpenCelebration(true);
      }
    }, 250);
    return () => clearInterval(id);
  }, []);

  const handleTap = () => {
    if (stage !== 'idle') return;
    if (!isUnlocked) {
      setLockedHint(true);
      setTimeout(() => setLockedHint(false), 2200);
      return;
    }
    triggerOpenCelebration(false);
  };

  const parts = formatCountdown(remainingMs);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.08, filter: 'blur(6px)' }}
      transition={{ duration: 0.7, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5"
      style={{ backgroundColor: '#9088C6' }}
    >
      {/* Tiled "Happy Birthday" Script Background (media_1797486326933_c837298d.jpg) */}
      <motion.div
        aria-hidden="true"
        animate={
          stage === 'glowing_pop'
            ? { scale: 1.08, filter: 'brightness(1.32) saturate(1.25)' }
            : { scale: 1, filter: 'brightness(1) saturate(1)' }
        }
        transition={{ duration: 0.75, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'url(./assets/wallset/envelope-happy-birthday-bg.jpg)',
          backgroundRepeat: 'repeat-x',
          backgroundPosition: 'center',
          backgroundSize: 'auto 100%',
        }}
      />

      {/* Soft lavender vignette & glowing center aura */}
      <motion.div
        aria-hidden="true"
        animate={
          stage === 'glowing_pop'
            ? { opacity: 0.95, scale: 1.25 }
            : { opacity: 0.65, scale: 1 }
        }
        transition={{ duration: 0.7 }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(251, 207, 232, 0.34) 0%, rgba(124, 114, 188, 0.42) 48%, rgba(56, 46, 108, 0.62) 100%)',
        }}
      />

      {/* Discreet Preview Toggle (visible before Jan 9 so you can test anytime) */}
      {!isBirthdayReached && stage === 'idle' && (
        <button
          type="button"
          onClick={() => setPreviewUnlocked((v) => !v)}
          className="fixed right-4 top-4 z-30 flex items-center gap-1.5 rounded-full border border-white/45 bg-[#312661]/35 px-3 py-1.5 text-[11px] font-semibold text-[#FCE7F3] backdrop-blur-md transition hover:bg-[#312661]/55"
        >
          <Eye className="h-3.5 w-3.5 text-[#F9A8D4]" />
          <span>{previewUnlocked ? 'Back to Timer' : 'Preview'}</span>
        </button>
      )}

      <AnimatePresence mode="wait">
        {stage === 'idle' ? (
          <motion.div
            key="envelope-card"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: -24, transition: { duration: 0.28 } }}
            className="relative z-10 flex w-full max-w-sm flex-col items-center"
          >
            <p className="mb-4 rounded-full border border-white/45 bg-[#312661]/35 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#FCE7F3] backdrop-blur-md">
              {isUnlocked ? 'A Little Birthday Keepsake' : 'Unlocks 9th Jan • 12:00 AM'}
            </p>

            {/* Live Countdown Until Start of 9th January */}
            {!isUnlocked && (
              <div className="mb-4 grid w-full grid-cols-4 gap-2 rounded-2xl border border-white/50 bg-[#2B1F54]/45 p-3 text-center shadow-[0_14px_34px_rgba(38,27,88,0.32)] backdrop-blur-xl">
                {[
                  { label: 'Days', value: parts.days },
                  { label: 'Hours', value: parts.hours },
                  { label: 'Mins', value: parts.minutes },
                  { label: 'Secs', value: parts.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-xl border border-white/25 bg-white/15 px-1.5 py-2"
                  >
                    <div className="font-display text-2xl font-bold tabular-nums leading-none text-white drop-shadow">
                      {unit.value}
                    </div>
                    <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#FBCFE8]">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Dreamy Lavender & Blush Envelope */}
            <motion.button
              type="button"
              onClick={handleTap}
              whileHover={isUnlocked ? { scale: 1.03, y: -4 } : { scale: 1.01 }}
              whileTap={{ scale: 0.96 }}
              animate={lockedHint ? { x: [-5, 5, -4, 4, 0] } : { x: 0 }}
              transition={{ duration: 0.35 }}
              className="group relative flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-[30px] border-2 border-white/70 bg-gradient-to-br from-[#FBF4FF]/88 via-[#E7D8FA]/84 to-[#C8BEF0]/86 p-8 shadow-[0_28px_80px_rgba(38,27,88,0.42)] backdrop-blur-xl"
            >
              {/* Envelope Flap Lines */}
              <svg
                aria-hidden="true"
                viewBox="0 0 400 260"
                className="pointer-events-none absolute inset-0 h-full w-full rounded-[30px] opacity-70"
                preserveAspectRatio="none"
              >
                <path d="M0 0 L200 142 L400 0" fill="none" stroke="#B79FE5" strokeWidth="2" />
                <path
                  d="M0 260 L155 135 M400 260 L245 135"
                  fill="none"
                  stroke="#C9B6EE"
                  strokeWidth="1.5"
                />
              </svg>

              {/* Glowing Wax Seal Crest */}
              <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#FCE7F3] bg-gradient-to-br from-[#F48FB1] via-[#A78BFA] to-[#6AB4DC] shadow-[0_10px_32px_rgba(167,139,250,0.55)] transition-transform duration-300 group-hover:scale-105">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/65 bg-[#312661]/20">
                  <span className="font-display text-3xl font-bold italic text-white drop-shadow">
                    18
                  </span>
                </div>
                {!isUnlocked && (
                  <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-white bg-[#2B1F54] text-[#FCE7F3] shadow">
                    <Lock className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>

              <div className="relative z-10 mt-5 text-center">
                <h1 className="font-display text-3xl font-semibold italic text-[#2B1F54]">
                  {isUnlocked ? 'Tap to open your surprise' : 'Surprise locked until 9th Jan'}
                </h1>
                <p className="mt-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#5B448E]">
                  {isUnlocked ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-[#D96B9E]" />
                      <span>Chapter Eighteen awaits inside</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-3.5 w-3.5 text-[#D96B9E]" />
                      <span>
                        {lockedHint
                          ? 'Opens automatically at 12:00 AM on Jan 9 💜'
                          : 'Auto-wishes Aalu ki Maa at midnight ✨'}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </motion.button>
          </motion.div>
        ) : (
          /* Cool Glowing "Happy Birthday" Pop-Out Transition */
          <motion.div
            key="happy-birthday-pop"
            initial={{ scale: 0.45, opacity: 0, y: 20 }}
            animate={{
              scale: [0.45, 1.24, 1.06],
              opacity: [0, 1, 1],
              y: [20, -8, 0],
            }}
            transition={{ duration: 0.72, ease: 'easeOut' }}
            className="relative z-20 flex flex-col items-center text-center"
          >
            {/* Radiant Expanding Glow Halo */}
            <motion.div
              initial={{ scale: 0.4, opacity: 0.95 }}
              animate={{ scale: 2.7, opacity: 0 }}
              transition={{ duration: 1.05, ease: 'easeOut' }}
              className="pointer-events-none absolute h-64 w-64 rounded-full bg-gradient-to-r from-[#F9A8D4] via-[#C4B5FD] to-[#7DD3FC] blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-16 -inset-y-10 rounded-full bg-[#312661]/55 blur-2xl"
            />

            <span className="relative z-10 mb-2 text-xs font-bold uppercase tracking-[0.35em] text-[#FFF1F7] drop-shadow-[0_0_16px_rgba(249,168,212,0.95)]">
              9th January • Chapter Eighteen
            </span>

            <h1
              className="font-display relative z-10 text-6xl font-bold italic text-white sm:text-7xl"
              style={{
                textShadow:
                  '0 0 18px rgba(255,255,255,1), 0 0 42px rgba(244,114,182,0.98), 0 0 84px rgba(167,139,250,0.95), 0 0 120px rgba(125,211,252,0.85)',
              }}
            >
              Happy Birthday, Aalu ki Maa ✨
            </h1>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
