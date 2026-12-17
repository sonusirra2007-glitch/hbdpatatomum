import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { triggerBalloonGlitterSpill } from '../utils/popGlitter';

const BALLOON_PALETTE = [
  { fill: '#F3B4D8', highlight: '#FFF5FA', string: '#F3D58D' }, // Blush Heart Rose
  { fill: '#C3A2EA', highlight: '#F6EEFF', string: '#F3D58D' }, // Orchid Lavender
  { fill: '#7775BD', highlight: '#DBD8F8', string: '#E7C67A' }, // Twilight Indigo
  { fill: '#7CC0E6', highlight: '#EBF8FF', string: '#F3D58D' }, // Ocean Sky Aqua
  { fill: '#FFF0E6', highlight: '#FFFFFF', string: '#D8B15A' }, // Warm Heart Cream
];

function GlossyBalloon({ color, size = 64, style, className = '', onPop }) {
  return (
    <motion.button
      type="button"
      aria-label="Pop balloon for glitter"
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 1.24 }}
      onClick={onPop}
      style={{ width: size, ...style }}
      className={`pointer-events-auto cursor-pointer select-none border-0 bg-transparent p-0 focus:outline-none ${className}`}
    >
      <svg viewBox="0 0 100 160" className="w-full overflow-visible drop-shadow-[0_12px_20px_rgba(74,43,95,0.16)]">
        <defs>
          <radialGradient id={`grad-${color.fill.replace('#', '')}`} cx="34%" cy="28%" r="65%">
            <stop offset="0%" stopColor={color.highlight} />
            <stop offset="45%" stopColor={color.fill} />
            <stop offset="100%" stopColor={color.fill} stopOpacity="0.92" />
          </radialGradient>
        </defs>
        {/* Curly ribbon */}
        <path
          d="M50 106 Q42 122 52 135 Q58 147 48 160"
          fill="none"
          stroke={color.string}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Balloon knot */}
        <polygon points="45,103 55,103 50,97" fill={color.fill} />
        {/* Balloon body */}
        <ellipse
          cx="50"
          cy="52"
          rx="36"
          ry="44"
          fill={`url(#grad-${color.fill.replace('#', '')})`}
        />
        {/* Specular shine */}
        <ellipse
          cx="35"
          cy="34"
          rx="8"
          ry="15"
          transform="rotate(-22 35 34)"
          fill="#FFFFFF"
          opacity="0.52"
        />
      </svg>
    </motion.button>
  );
}

export default function BalloonBurstOverlay({ burstActive, scrollY = 0 }) {
  const [poppedIds, setPoppedIds] = useState([]);
  const [glitterFlashes, setGlitterFlashes] = useState([]);

  const burstBalloons = useMemo(
    () =>
      Array.from({ length: 24 }, (_, idx) => ({
        id: `wave-${idx}`,
        leftPct: 4 + ((idx * 17) % 92),
        delay: (idx % 6) * 0.08,
        duration: 2.4 + (idx % 5) * 0.45,
        size: 52 + (idx % 4) * 14,
        sway: (idx % 2 === 0 ? 1 : -1) * (18 + (idx % 3) * 14),
        popsAtTop: idx % 3 === 0,
        color: BALLOON_PALETTE[idx % BALLOON_PALETTE.length],
      })),
    []
  );

  // Side-framing balloons that remain gently bobbing on left & right after burst
  const sideBalloons = useMemo(
    () => [
      { id: 'L1', side: 'left', top: '16%', x: '2%', size: 64, delay: 0.4, color: BALLOON_PALETTE[0], depth: 0.08 },
      { id: 'L2', side: 'left', top: '48%', x: '4%', size: 54, delay: 1.1, color: BALLOON_PALETTE[3], depth: 0.14 },
      { id: 'L3', side: 'left', top: '74%', x: '1%', size: 70, delay: 0.7, color: BALLOON_PALETTE[2], depth: 0.05 },
      { id: 'R1', side: 'right', top: '18%', x: '2%', size: 66, delay: 0.6, color: BALLOON_PALETTE[1], depth: 0.10 },
      { id: 'R2', side: 'right', top: '52%', x: '3%', size: 58, delay: 1.3, color: BALLOON_PALETTE[4], depth: 0.15 },
      { id: 'R3', side: 'right', top: '76%', x: '2%', size: 62, delay: 0.9, color: BALLOON_PALETTE[0], depth: 0.06 },
    ],
    []
  );

  const [showBurstWave, setShowBurstWave] = useState(false);

  useEffect(() => {
    if (!burstActive) return;
    setShowBurstWave(true);
    const timer = setTimeout(() => setShowBurstWave(false), 3600);
    return () => clearTimeout(timer);
  }, [burstActive]);

  const handlePopBalloon = (id, colorHex, e, respawn = true) => {
    e.stopPropagation();
    const cx = e.clientX || (e.currentTarget.getBoundingClientRect().left + e.currentTarget.getBoundingClientRect().width / 2);
    const cy = e.clientY || (e.currentTarget.getBoundingClientRect().top + e.currentTarget.getBoundingClientRect().height / 2);

    triggerBalloonGlitterSpill(cx, cy, colorHex);
    setPoppedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));

    const flashId = `${id}-${Date.now()}`;
    setGlitterFlashes((prev) => [...prev, { id: flashId, x: cx, y: cy, color: colorHex }]);
    setTimeout(() => {
      setGlitterFlashes((prev) => prev.filter((f) => f.id !== flashId));
    }, 900);

    if (respawn) {
      setTimeout(() => {
        setPoppedIds((prev) => prev.filter((item) => item !== id));
      }, 3200);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Initial Burst Rising & Popping Balloons */}
      <AnimatePresence>
        {showBurstWave &&
          burstBalloons.map((b) =>
            poppedIds.includes(b.id) ? null : (
              <motion.div
                key={b.id}
                initial={{ y: '108vh', x: 0, opacity: 0, scale: 0.65 }}
                animate={{
                  y: b.popsAtTop ? ['108vh', '30vh', '16vh'] : ['108vh', '35vh', '-26vh'],
                  x: [0, b.sway, -b.sway * 0.6],
                  opacity: b.popsAtTop ? [0, 1, 1, 0] : [0, 1, 1, 0.8],
                  scale: b.popsAtTop ? [0.7, 1, 1.24, 0] : [0.7, 1, 1.02],
                }}
                exit={{ scale: 1.35, opacity: 0, transition: { duration: 0.14 } }}
                transition={{
                  duration: b.duration,
                  delay: b.delay,
                  ease: 'easeOut',
                }}
                style={{ position: 'absolute', left: `${b.leftPct}%`, top: 0 }}
              >
                <GlossyBalloon
                  color={b.color}
                  size={b.size}
                  onPop={(e) => handlePopBalloon(b.id, b.color.fill, e, false)}
                />
              </motion.div>
            )
          )}
      </AnimatePresence>

      {/* Lingering Floating Balloons Framing Left & Right Sides (Tappable to Pop & Spill Glitter!) */}
      <AnimatePresence>
        {burstActive &&
          sideBalloons.map((sb) => {
            if (poppedIds.includes(sb.id)) return null;
            const parallaxY = -(scrollY * sb.depth);
            return (
              <motion.div
                key={sb.id}
                initial={{ opacity: 0, y: 120, scale: 0.7 }}
                animate={{
                  opacity: 0.94,
                  y: [parallaxY, parallaxY - 14, parallaxY],
                  x: [0, sb.side === 'left' ? 6 : -6, 0],
                  rotate: [0, sb.side === 'left' ? 3 : -3, 0],
                  scale: 1,
                }}
                exit={{ scale: 1.4, opacity: 0, transition: { duration: 0.14 } }}
                transition={{
                  opacity: { duration: 0.9, delay: 0.5 + sb.delay * 0.3 },
                  scale: { duration: 0.9, delay: 0.5 + sb.delay * 0.3 },
                  y: { duration: 4.5 + sb.delay, repeat: Infinity, ease: 'easeInOut' },
                  x: { duration: 5.5 + sb.delay, repeat: Infinity, ease: 'easeInOut' },
                  rotate: { duration: 5 + sb.delay, repeat: Infinity, ease: 'easeInOut' },
                }}
                style={{
                  position: 'absolute',
                  top: sb.top,
                  [sb.side]: sb.x,
                }}
              >
                <GlossyBalloon
                  color={sb.color}
                  size={sb.size}
                  onPop={(e) => handlePopBalloon(sb.id, sb.color.fill, e, true)}
                />
              </motion.div>
            );
          })}
      </AnimatePresence>

      {/* Local Falling Glitter Shimmer Rings Right Where Each Balloon Pops */}
      <AnimatePresence>
        {glitterFlashes.map((flash) => (
          <div
            key={flash.id}
            style={{ left: flash.x, top: flash.y }}
            className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2"
          >
            {Array.from({ length: 14 }, (_, i) => {
              const angle = (i / 14) * Math.PI * 2;
              const dist = 34 + (i % 3) * 24;
              return (
                <motion.span
                  key={i}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                  animate={{
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist + 42,
                    scale: [1.2, 0.9, 0],
                    opacity: [1, 0.95, 0],
                    rotate: 180,
                  }}
                  transition={{ duration: 0.78, ease: 'easeOut' }}
                  style={{
                    backgroundColor: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#FDE047' : flash.color,
                  }}
                  className="absolute h-2 w-2 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                />
              );
            })}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
