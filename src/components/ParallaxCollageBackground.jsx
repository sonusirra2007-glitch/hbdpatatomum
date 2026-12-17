import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Animated canvas overlay rendering moving, glowing concentric heart lines
 * aligned to the painted heart background (cake-heart-bg.jpg).
 */
function GlowingHeartLinesCanvas({ scrollProgress, pointer }) {
  const canvasRef = useRef(null);
  const propsRef = useRef({ scrollProgress, pointer });
  propsRef.current = { scrollProgress, pointer };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawHeartPath = (cx, cy, scale) => {
      ctx.beginPath();
      const steps = 110;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        // Classic parametric heart curve tuned to match the painted heart proportions
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        );
        const px = cx + hx * scale;
        const py = cy + hy * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const ringColors = [
      'rgba(255, 244, 232, 0.85)', // Warm cream center
      'rgba(249, 168, 212, 0.82)', // Blush rose
      'rgba(196, 181, 253, 0.82)', // Soft lavender
      'rgba(125, 211, 252, 0.80)', // Sky aqua outer
    ];

    const start = performance.now();
    const render = (now) => {
      const elapsed = (now - start) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const { scrollProgress: sp, pointer: ptr } = propsRef.current;
      const cx = w * 0.5 + ptr.x * -14;
      const cy = h * 0.52 - sp * 45 + ptr.y * -12;
      const maxRadiusScale = Math.max(w, h) * 0.046;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const ringCount = 13;
      for (let i = 0; i < ringCount; i++) {
        // Continuous outward ripple phase 0..1
        const phase = (i / ringCount + elapsed * 0.085) % 1;
        const scale = 2.2 + Math.pow(phase, 1.08) * maxRadiusScale;
        const alpha = Math.sin(phase * Math.PI) * 0.72;
        const colorIdx = Math.min(ringColors.length - 1, Math.floor(phase * ringColors.length));

        // Base glowing concentric heart contour
        ctx.strokeStyle = ringColors[colorIdx];
        ctx.lineWidth = 1.6 + phase * 2.2;
        ctx.shadowColor = colorIdx <= 1 ? '#F9A8D4' : colorIdx === 2 ? '#A78BFA' : '#7DD3FC';
        ctx.shadowBlur = 16 + Math.sin(elapsed * 2 + i) * 6;
        ctx.globalAlpha = alpha;
        ctx.setLineDash([]);
        drawHeartPath(cx, cy, scale);
        ctx.stroke();

        // Moving bright light streaks racing along the heart line!
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2 + phase * 1.4;
        ctx.shadowColor = '#FFFFFF';
        ctx.shadowBlur = 22;
        ctx.globalAlpha = alpha * 0.85;
        ctx.setLineDash([28 + phase * 36, 95 + phase * 40]);
        ctx.lineDashOffset = -(elapsed * (65 + i * 7));
        drawHeartPath(cx, cy, scale);
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
    />
  );
}

function FloatingLayer({
  children,
  scrollProgress,
  pointer,
  scrollSpeed = 20,
  pointerSpeed = 18,
  bobY = 8,
  bobDuration = 5,
  rotate = 0,
  className = '',
  style = {},
}) {
  const ty = -scrollProgress * scrollSpeed + pointer.y * -pointerSpeed;
  const tx = pointer.x * -pointerSpeed;

  return (
    <div
      className={`pointer-events-none absolute transition-transform duration-200 ease-out ${className}`}
      style={{
        ...style,
        transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rotate}deg)`,
      }}
    >
      <motion.div
        animate={{ y: [-bobY / 2, bobY / 2, -bobY / 2] }}
        transition={{ duration: bobDuration, repeat: Infinity, ease: 'easeInOut' }}
      >
        {children}
      </motion.div>
    </div>
  );
}

function PolaroidFrame({ variant = 'lavender', children }) {
  const isLavender = variant === 'lavender';
  const frameStyle = isLavender
    ? {
        background: 'linear-gradient(145deg, rgba(255,244,248,0.92), rgba(232,216,252,0.92))',
        border: '1.5px solid rgba(255,255,255,0.85)',
      }
    : {
        background: 'linear-gradient(145deg, rgba(232,246,255,0.92), rgba(212,196,246,0.92))',
        border: '1.5px solid rgba(255,255,255,0.85)',
      };

  return (
    <div
      style={frameStyle}
      className="relative rounded-2xl p-2.5 pb-6 shadow-[0_18px_45px_rgba(49,38,97,0.28)] backdrop-blur-md sm:p-3 sm:pb-7"
    >
      <div className="overflow-hidden rounded-lg bg-[#1D1C1F] shadow-inner">{children}</div>
    </div>
  );
}

export default function ParallaxCollageBackground({ scrollProgress = 0 }) {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setPointer({ x: nx, y: ny });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#5D84B4]"
    >
      {/* LAYER 0: Full-Screen Painted Concentric Heart Background (media_1797486498146_1ca12eca.jpg) */}
      <div
        className="absolute -inset-8 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${pointer.x * -10}px, ${-scrollProgress * 28 + pointer.y * -8}px, 0) scale(${1.06 + scrollProgress * 0.06})`,
          backgroundImage: 'url(./assets/wallset/cake-heart-bg.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* LAYER 1: Moving & Glowing Concentric Heart Lines */}
      <GlowingHeartLinesCanvas scrollProgress={scrollProgress} pointer={pointer} />

      {/* Subtle center luminosity so the 3D cake pops */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 52%, rgba(255, 241, 232, 0.16) 0%, rgba(49, 38, 97, 0.12) 100%)',
        }}
      />

      {/* LAYER 2A: PHOTO SLOT 1 — Pink Sony Camera + Cat Meme (Top-Left, Clearly Visible) */}
      <FloatingLayer
        scrollProgress={scrollProgress}
        pointer={pointer}
        scrollSpeed={95}
        pointerSpeed={24}
        bobY={10}
        bobDuration={5.4}
        rotate={-4}
        className="left-[2%] top-[12%] w-[165px] sm:left-[3%] sm:top-[11%] sm:w-[245px] md:w-[285px]"
      >
        <div className="relative">
          <img
            src="./assets/wallset/layers/sony-camera-clean.png"
            alt="Sony pink digital camera with cat meme"
            className="w-full drop-shadow-[0_18px_36px_rgba(38,24,78,0.34)]"
          />
          <img
            src="./assets/wallset/layers/cat-peeking-badge.png"
            alt="Cute peeking bow cat"
            className="absolute -right-5 -top-5 h-12 w-12 rounded-full border-2 border-white shadow-md sm:-right-7 sm:-top-7 sm:h-16 sm:w-16"
          />
        </div>
      </FloatingLayer>

      {/* LAYER 2B: PHOTO SLOT 2 — Her Portrait in Lavender-Blush Polaroid (Mid-Left) */}
      <FloatingLayer
        scrollProgress={scrollProgress}
        pointer={pointer}
        scrollSpeed={135}
        pointerSpeed={32}
        bobY={12}
        bobDuration={6.2}
        rotate={-8}
        className="left-[3%] top-[46%] w-[135px] sm:left-[4%] sm:top-[44%] sm:w-[195px] md:w-[225px]"
      >
        <PolaroidFrame variant="lavender">
          <img
            src="./assets/wallset/layers/photo-polaroid-girl.png"
            alt="Birthday girl portrait"
            className="aspect-[15/16] w-full object-cover object-top"
          />
        </PolaroidFrame>
      </FloatingLayer>

      {/* LAYER 2C: PHOTO SLOT 3 — Birthday Wishes Message in Sky-Lilac Polaroid (Right Side) */}
      <FloatingLayer
        scrollProgress={scrollProgress}
        pointer={pointer}
        scrollSpeed={115}
        pointerSpeed={28}
        bobY={11}
        bobDuration={5.8}
        rotate={7}
        className="right-[2.5%] top-[14%] w-[155px] sm:right-[3.5%] sm:top-[15%] sm:w-[225px] md:w-[260px]"
      >
        <PolaroidFrame variant="sky">
          <img
            src="./assets/wallset/layers/photo-polaroid-wish.png"
            alt="Heartfelt birthday message"
            className="aspect-[3/4] w-full bg-[#1E1F1E] object-contain"
          />
        </PolaroidFrame>
      </FloatingLayer>

      {/* LAYER 3: Floating Scrapbook Badges & Glowing Star */}
      <FloatingLayer
        scrollProgress={scrollProgress}
        pointer={pointer}
        scrollSpeed={160}
        pointerSpeed={36}
        bobY={14}
        bobDuration={4.6}
        rotate={14}
        className="right-[24%] top-[6%] hidden sm:block"
      >
        <svg viewBox="0 0 100 100" className="h-14 w-14 drop-shadow-[0_0_16px_rgba(249,168,212,0.85)] md:h-16 md:w-16">
          <defs>
            <linearGradient id="heartThemeStar" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF4EA" />
              <stop offset="50%" stopColor="#F49AC2" />
              <stop offset="100%" stopColor="#8FD3F4" />
            </linearGradient>
          </defs>
          <polygon
            points="50,6 62,36 94,38 69,58 77,90 50,72 23,90 31,58 6,38 38,36"
            fill="url(#heartThemeStar)"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
        </svg>
      </FloatingLayer>

      <FloatingLayer
        scrollProgress={scrollProgress}
        pointer={pointer}
        scrollSpeed={170}
        pointerSpeed={38}
        bobY={12}
        bobDuration={5.1}
        rotate={-6}
        className="bottom-[5%] left-[19%] hidden sm:block"
      >
        <img
          src="./assets/wallset/layers/kitten-partyhat-badge.png"
          alt="Party hat kitten"
          className="h-24 w-24 rounded-full border-4 border-white/90 object-cover shadow-[0_14px_30px_rgba(49,38,97,0.3)] md:h-28 md:w-28"
        />
      </FloatingLayer>

      <FloatingLayer
        scrollProgress={scrollProgress}
        pointer={pointer}
        scrollSpeed={150}
        pointerSpeed={34}
        bobY={10}
        bobDuration={4.9}
        rotate={5}
        className="bottom-[22%] right-[5%] hidden sm:block"
      >
        <img
          src="./assets/wallset/layers/kitten-matcha-badge.png"
          alt="Bow kitten with matcha"
          className="h-24 w-24 rounded-full border-4 border-white/90 object-cover shadow-[0_14px_30px_rgba(49,38,97,0.3)] md:h-28 md:w-28"
        />
      </FloatingLayer>

      <FloatingLayer
        scrollProgress={scrollProgress}
        pointer={pointer}
        scrollSpeed={185}
        pointerSpeed={42}
        bobY={14}
        bobDuration={4.4}
        rotate={10}
        className="bottom-[4%] right-[18%] hidden sm:block"
      >
        <img
          src="./assets/wallset/layers/disco-ball-clean.png"
          alt="Sparkling disco ball"
          className="h-20 w-20 rounded-full shadow-[0_14px_30px_rgba(49,38,97,0.3)] md:h-24 md:w-24"
        />
      </FloatingLayer>
    </div>
  );
}
