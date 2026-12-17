import React, { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';

const FINALE_COLORS = [
  '#EC4899',
  '#A855F7',
  '#3B82F6',
  '#FDE047',
  '#F9A8D4',
  '#FFFFFF',
];

function playBigPopFanfare() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Deep celebratory pop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    // Shimmering arpeggio sparkle chord
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
      const t0 = now + 0.04 + idx * 0.055;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.06, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.55);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.56);
    });
  } catch {
    // Ignore audio errors
  }
}

export default function BigFinaleBalloon({ phase }) {
  // phase: 'idle' | 'swelling' | 'popped'
  const insideSparkles = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        cx: 28 + ((i * 31) % 44), // % inside balloon
        cy: 20 + ((i * 23) % 52),
        delay: (i % 5) * 0.12,
        symbol: i % 3 === 0 ? '✦' : i % 3 === 1 ? '♥' : '★',
        color: FINALE_COLORS[i % FINALE_COLORS.length],
        size: 11 + (i % 3) * 4,
      })),
    []
  );

  const shockBurstItems = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const angle = (i / 30) * Math.PI * 2;
        const dist = 120 + (i % 4) * 70;
        return {
          id: i,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist + 55,
          rot: (i % 2 === 0 ? 1 : -1) * (160 + i * 12),
          symbol: i % 4 === 0 ? '♥' : i % 4 === 1 ? '✦' : i % 4 === 2 ? '★' : '●',
          color: FINALE_COLORS[i % FINALE_COLORS.length],
          size: 14 + (i % 4) * 5,
        };
      }),
    []
  );

  useEffect(() => {
    if (phase !== 'popped') return;

    playBigPopFanfare();

    // Multi-wave holographic glitter & star explosion from center
    confetti({
      particleCount: 110,
      spread: 140,
      startVelocity: 42,
      gravity: 0.78,
      scalar: 1.0,
      ticks: 140,
      shapes: ['star', 'circle'],
      origin: { x: 0.5, y: 0.45 },
      colors: FINALE_COLORS,
    });

    setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 75,
        startVelocity: 36,
        shapes: ['star', 'circle'],
        origin: { x: 0.15, y: 0.55 },
        colors: FINALE_COLORS,
      });
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 75,
        startVelocity: 36,
        shapes: ['star', 'circle'],
        origin: { x: 0.85, y: 0.55 },
        colors: FINALE_COLORS,
      });
    }, 130);
  }, [phase]);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden">
      <AnimatePresence>
        {phase === 'swelling' && (
          <motion.div
            key="giant-balloon"
            initial={{ scale: 0.25, y: 180, opacity: 0 }}
            animate={{
              scale: [0.3, 0.92, 1.08, 1.14],
              y: [160, -10, -18, -22],
              opacity: [0, 1, 1, 1],
              rotate: [-4, 3, -2, 2],
            }}
            exit={{
              scale: 1.48,
              opacity: 0,
              transition: { duration: 0.12, ease: 'easeOut' },
            }}
            transition={{ duration: 0.92, ease: 'easeOut' }}
            className="relative flex flex-col items-center"
          >
            {/* Big Translucent Iridescent Surprise Balloon filled with swirling sparkles & hearts */}
            <div
              className="relative h-72 w-60 overflow-hidden rounded-[50%_50%_48%_48%/46%_46%_54%_54%] border-2 border-white/80 shadow-[0_24px_75px_rgba(168,85,247,0.45),inset_0_0_42px_rgba(255,255,255,0.65)] backdrop-blur-md"
              style={{
                background:
                  'radial-gradient(circle at 32% 26%, rgba(255,255,255,0.85) 0%, rgba(244,114,182,0.45) 36%, rgba(168,85,247,0.42) 70%, rgba(59,130,246,0.46) 100%)',
              }}
            >
              {/* Glossy highlight streak */}
              <div className="absolute left-6 top-7 h-24 w-8 rotate-[-22deg] rounded-full bg-white/55 blur-[1px]" />

              {/* Center glowing 18 emblem inside the balloon */}
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-display animate-pulse text-7xl font-bold italic text-white drop-shadow-[0_0_24px_rgba(253,224,71,0.95)]">
                  18
                </span>
              </div>

              {/* Swirling sparkles, stars & hearts trapped inside the big balloon */}
              {insideSparkles.map((sp) => (
                <motion.span
                  key={sp.id}
                  animate={{
                    y: [-10, 10, -10],
                    x: [-8, 8, -8],
                    rotate: [0, 180, 360],
                    scale: [0.85, 1.25, 0.85],
                  }}
                  transition={{
                    duration: 1.4,
                    delay: sp.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{
                    left: `${sp.cx}%`,
                    top: `${sp.cy}%`,
                    color: sp.color,
                    fontSize: sp.size,
                  }}
                  className="absolute drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                >
                  {sp.symbol}
                </motion.span>
              ))}
            </div>

            {/* Knot & shimmering gold curly tail */}
            <div className="-mt-1 h-3 w-4 rotate-180 bg-[#EC4899]/70 [clip-path:polygon(50%_0%,0%_100%,100%_100%)]" />
            <svg viewBox="0 0 40 90" className="-mt-0.5 h-20 w-8 overflow-visible">
              <path
                d="M20 0 Q10 24 24 44 Q32 62 18 88"
                fill="none"
                stroke="#F5D06F"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
        )}

        {phase === 'popped' && (
          <div key="finale-explosion" className="relative flex items-center justify-center">
            {/* Expanding iridescent shockwave ring */}
            <motion.div
              initial={{ scale: 0.3, opacity: 0.95 }}
              animate={{ scale: 4.5, opacity: 0 }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
              className="absolute h-44 w-44 rounded-full border-4 border-white/90 shadow-[0_0_50px_rgba(236,72,153,0.75)]"
            />
            <motion.div
              initial={{ scale: 0.2, opacity: 0.85 }}
              animate={{ scale: 3.4, opacity: 0 }}
              transition={{ duration: 0.72, delay: 0.06, ease: 'easeOut' }}
              className="absolute h-44 w-44 rounded-full border-4 border-[#FDE047]/80"
            />

            {/* Radiating hearts, stars & glitters spilling out of the big balloon */}
            {shockBurstItems.map((item) => (
              <motion.span
                key={item.id}
                initial={{ x: 0, y: 0, scale: 0.3, opacity: 1, rotate: 0 }}
                animate={{
                  x: item.dx,
                  y: item.dy,
                  scale: [0.4, 1.35, 0.9, 0],
                  opacity: [1, 1, 0.9, 0],
                  rotate: item.rot,
                }}
                transition={{ duration: 1.25, ease: 'easeOut' }}
                style={{ color: item.color, fontSize: item.size }}
                className="absolute drop-shadow-[0_0_10px_rgba(255,255,255,0.95)]"
              >
                {item.symbol}
              </motion.span>
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
