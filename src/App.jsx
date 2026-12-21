import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Camera,
  ChevronDown,
  Flame,
  Mic,
  SlidersHorizontal,
  Sparkles,
  Wind,
} from 'lucide-react';
import AsciiLiliesFireworksOverlay from './components/AsciiLiliesFireworksOverlay';
import AsciiRoseOverlay from './components/AsciiRoseOverlay';
import BalloonBurstOverlay from './components/BalloonBurstOverlay';
import BigFinaleBalloon from './components/BigFinaleBalloon';
import BirthdayStage3D from './components/BirthdayStage3D';
import CakeStyleChooser from './components/CakeStyleChooser';
import {
  LEFT_NOSTRIL_COORDS,
  RIGHT_NOSTRIL_COORDS,
} from './components/CenterpieceCake';
import EnvelopeSealScreen from './components/EnvelopeSealScreen';
import HeartfeltMessageCard from './components/HeartfeltMessageCard';
import ParallaxCollageBackground from './components/ParallaxCollageBackground';

const CONFETTI_COLORS = ['#C8A6F2', '#E5CEF8', '#D8B15A', '#FBF5EE', '#8B5FA8'];

export default function App() {
  const [opened, setOpened] = useState(false);
  const [selectedCakeId, setSelectedCakeId] = useState('butterflyDrip3D');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrollY, setScrollY] = useState(0);

  // 'cake_intro' | 'kicking_17' | 'photo_reveal' | 'candles_blown'
  const [step, setStep] = useState('cake_intro');
  const [manualStepLock, setManualStepLock] = useState(false);

  const [candlesLit, setCandlesLit] = useState(true);
  const [smokeActive, setSmokeActive] = useState(false);
  const [finaleBalloonPhase, setFinaleBalloonPhase] = useState('idle'); // 'idle' | 'swelling' | 'popped'
  const [roseOpen, setRoseOpen] = useState(false);
  const [liliesOpen, setLiliesOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);

  // Mic blow detector state
  const [micActive, setMicActive] = useState(false);
  const [blowLevel, setBlowLevel] = useState(0);
  const micStreamRef = useRef(null);
  const micCtxRef = useRef(null);
  const micRafRef = useRef(null);

  // Optional live calibrator for fine-tuning nostril coordinates on friend-photo-4.png
  const [calibratorOpen, setCalibratorOpen] = useState(false);
  const [nostrilCoords, setNostrilCoords] = useState({
    left: { ...LEFT_NOSTRIL_COORDS },
    right: { ...RIGHT_NOSTRIL_COORDS },
  });

  const handleOpenEnvelope = () => {
    setOpened(true);
    confetti({
      particleCount: 85,
      spread: 80,
      origin: { y: 0.58 },
      colors: CONFETTI_COLORS,
    });
  };

  // Scroll-Driven 3D Camera & Step Orchestration
  useEffect(() => {
    if (!opened) return;

    const handleScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      setScrollY(y);
      setScrollProgress(progress);

      if (manualStepLock) return;

      if (progress < 0.22) {
        setStep('cake_intro');
      } else if (progress < 0.52) {
        setStep('kicking_17');
      } else if (candlesLit) {
        setStep('photo_reveal');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [opened, manualStepLock, candlesLit]);

  const cleanupMic = useCallback(() => {
    if (micRafRef.current) cancelAnimationFrame(micRafRef.current);
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (micCtxRef.current) {
      micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    setMicActive(false);
    setBlowLevel(0);
  }, []);

  useEffect(() => () => cleanupMic(), [cleanupMic]);

  const handleBlowOutCandles = useCallback(() => {
    if (!candlesLit) return;
    cleanupMic();
    setCandlesLit(false);
    setSmokeActive(true);
    setStep('candles_blown');

    // Stage 1: Big sparkle-filled surprise balloon swells into center
    setTimeout(() => {
      setFinaleBalloonPhase('swelling');
    }, 350);

    // Stage 2: Big balloon POPS with shockwave + glitter/heart/star spill!
    setTimeout(() => {
      setFinaleBalloonPhase('popped');
    }, 1300);

    // Stage 3: Bloom the 3D ASCII lilies + colorful fireworks & open the keepsake birthday card on top
    setTimeout(() => {
      setRoseOpen(false);
      setLiliesOpen(true);
      setCardOpen(true);
    }, 2250);

    setTimeout(() => {
      setFinaleBalloonPhase('idle');
    }, 2900);

    setTimeout(() => {
      setSmokeActive(false);
    }, 3400);
  }, [candlesLit, cleanupMic]);

  const startMicBlow = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      micCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);
      let hits = 0;

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 1; i <= 26; i++) sum += data[i];
        const avg = sum / 26;
        setBlowLevel(Math.min(100, Math.round((avg / 90) * 100)));

        if (avg > 54) hits += 1;
        else hits = Math.max(0, hits - 1);

        if (hits >= 9) {
          handleBlowOutCandles();
          return;
        }
        micRafRef.current = requestAnimationFrame(tick);
      };
      micRafRef.current = requestAnimationFrame(tick);
    } catch {
      setMicActive(false);
    }
  };

  const triggerStep = (targetStep) => {
    setManualStepLock(true);
    setFinaleBalloonPhase('idle');
    setRoseOpen(false);
    setLiliesOpen(false);
    if (targetStep === 'cake_intro') {
      setCandlesLit(true);
      setSmokeActive(false);
      setCardOpen(false);
      setStep('cake_intro');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (targetStep === 'kicking_17') {
      setCandlesLit(true);
      setSmokeActive(false);
      setCardOpen(false);
      setStep('kicking_17');
      window.scrollTo({
        top: (document.documentElement.scrollHeight - window.innerHeight) * 0.36,
        behavior: 'smooth',
      });
    } else if (targetStep === 'photo_reveal') {
      setCandlesLit(true);
      setSmokeActive(false);
      setCardOpen(false);
      setStep('photo_reveal');
      window.scrollTo({
        top: (document.documentElement.scrollHeight - window.innerHeight) * 0.85,
        behavior: 'smooth',
      });
    }
  };

  const handleReplay = () => {
    setManualStepLock(false);
    setCandlesLit(true);
    setSmokeActive(false);
    setFinaleBalloonPhase('idle');
    setRoseOpen(false);
    setLiliesOpen(false);
    setCardOpen(false);
    setStep('cake_intro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen text-[#2C163E]">
      {/* Opening Tap-to-Reveal Lavender Seal Screen */}
      <AnimatePresence>
        {!opened && <EnvelopeSealScreen onOpen={handleOpenEnvelope} />}
      </AnimatePresence>

      {/* Parallax Scrapbook Collage Background with the 3 Attached Photos */}
      {opened && <ParallaxCollageBackground scrollProgress={scrollProgress} />}

      {/* Explosion of Glossy Balloons + Lingering Side Framing Balloons */}
      <BalloonBurstOverlay burstActive={opened} scrollY={scrollY} />

      {/* Big Surprise Finale Balloon (swells & pops with glitters/hearts/stars when candles blow out) */}
      {opened && <BigFinaleBalloon phase={finaleBalloonPhase} />}

      {/* Fixed Scroll-Driven 3D Stage (Background Garland + Balloons + Centerpiece Cake) */}
      {opened && (
        <BirthdayStage3D
          cakeStyleId={selectedCakeId}
          scrollProgress={scrollProgress}
          step={step}
          candlesLit={candlesLit}
          smokeActive={smokeActive}
          nostrilCoords={nostrilCoords}
          onTapCandle={handleBlowOutCandles}
        />
      )}

      {/* Floating Top Navigation / Step Pills + Cake Chooser */}
      {opened && (
        <header className="pointer-events-none fixed inset-x-0 top-3 z-30 flex flex-col items-center gap-2 px-3">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/65 bg-white/35 px-3 py-1.5 shadow-[0_10px_30px_rgba(124,58,237,0.14)] backdrop-blur-xl">
            <button
              type="button"
              onClick={() => triggerStep('cake_intro')}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                step === 'cake_intro'
                  ? 'bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] text-white shadow-sm'
                  : 'text-[#2B1F54] hover:bg-white/55'
              }`}
            >
              1. The Cake
            </button>
            <button
              type="button"
              onClick={() => triggerStep('kicking_17')}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                step === 'kicking_17'
                  ? 'bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] text-white shadow-sm'
                  : 'text-[#2B1F54] hover:bg-white/55'
              }`}
            >
              2. 18 Kicks 17
            </button>
            <button
              type="button"
              onClick={() => triggerStep('photo_reveal')}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                step === 'photo_reveal' || step === 'candles_blown'
                  ? 'bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] text-white shadow-sm'
                  : 'text-[#2B1F54] hover:bg-white/55'
              }`}
            >
              3. Nose Candles
            </button>
          </div>
          <CakeStyleChooser
            selectedCakeId={selectedCakeId}
            onSelectCake={setSelectedCakeId}
          />
        </header>
      )}

      {/* Scroll-Driven Narrative Spacer + Fixed Bottom Story Card (keeps 3D Cake & Banner unobstructed) */}
      {opened && (
        <>
          <main aria-hidden="true" className="pointer-events-none relative z-0 h-[300vh]" />

          <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-4">
            <AnimatePresence mode="wait">
              {step === 'cake_intro' && (
                <motion.div
                  key="cake_intro"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="vellum-card pointer-events-auto w-full max-w-sm rounded-3xl px-5 py-4 text-center"
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#5B448E]">
                    Welcome to Eighteen
                  </p>
                  <h1 className="font-display mt-0.5 bg-gradient-to-r from-[#8D366B] via-[#4D3B94] to-[#2371A6] bg-clip-text text-3xl font-semibold italic text-transparent">
                    Happy 18th Birthday ✨
                  </h1>
                  <div className="mt-2.5 flex items-center justify-center gap-2">
                    <span className="flex items-center gap-1 text-xs font-medium text-[#2B1F54]">
                      Scroll down to glide closer
                      <ChevronDown className="h-3.5 w-3.5 animate-bounce text-[#D96B9E]" />
                    </span>
                    <button
                      type="button"
                      onClick={() => triggerStep('kicking_17')}
                      className="rounded-full bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] px-3.5 py-1 text-[11px] font-semibold text-white shadow-sm hover:opacity-95"
                    >
                      Watch 18 Kick 17 →
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 'kicking_17' && (
                <motion.div
                  key="kicking_17"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="vellum-card pointer-events-auto w-full max-w-sm rounded-3xl p-4 text-center"
                >
                  <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#5B448E]">
                    <Sparkles className="h-3 w-3 text-[#D96B9E]" />
                    <span>Step One · Out With the Old</span>
                  </div>
                  <h2 className="font-display bg-gradient-to-r from-[#8D366B] via-[#4D3B94] to-[#2371A6] bg-clip-text text-2xl font-semibold italic text-transparent">
                    18 Kicks 17 Goodbye!
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#2B1F54]">
                    Seventeen had a good run, but eighteen just walked in with a high kick.
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerStep('photo_reveal')}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:opacity-95"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Reveal the Edible Photo Gag →</span>
                  </button>
                </motion.div>
              )}

              {(step === 'photo_reveal' || step === 'candles_blown') && (
                <motion.div
                  key="photo_reveal"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="vellum-card pointer-events-auto w-full max-w-sm rounded-3xl p-4 text-center"
                >
                  <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#5B448E]">
                    <Flame className="h-3 w-3 text-[#D96B9E]" />
                    <span>
                      {candlesLit
                        ? 'Step Three · Nostril Candles Lit'
                        : 'Make a Wish Complete ✨'}
                    </span>
                  </div>

                  <h2 className="font-display bg-gradient-to-r from-[#8D366B] via-[#4D3B94] to-[#2371A6] bg-clip-text text-2xl font-semibold italic text-transparent">
                    {candlesLit ? 'Make a Wish & Blow!' : 'Happy 18th! 💜'}
                  </h2>

                  <p className="mt-1 text-xs font-medium text-[#2B1F54]">
                    {candlesLit
                      ? 'Two celebratory candles are burning right inside her nostrils—blow via mic or tap!'
                      : 'Wisps of lavender smoke carry your 18th birthday wish upward.'}
                  </p>

                  {candlesLit ? (
                    <div className="mt-3 space-y-2">
                      {micActive && (
                        <div className="flex items-center gap-2 rounded-xl bg-white/50 px-3 py-1.5 backdrop-blur-md">
                          <Wind className="h-3.5 w-3.5 text-[#7562C2]" />
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/60">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] transition-all duration-75"
                              style={{ width: `${blowLevel}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-semibold text-[#2B1F54]">
                            {blowLevel}%
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        {!micActive && (
                          <button
                            type="button"
                            onClick={startMicBlow}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/75 bg-white/45 px-3 py-2 text-xs font-semibold text-[#2B1F54] backdrop-blur-md transition hover:bg-white/70"
                          >
                            <Mic className="h-3.5 w-3.5 text-[#7562C2]" />
                            <span>Blow via Mic</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleBlowOutCandles}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] px-3 py-2 text-xs font-bold text-white shadow-md transition hover:opacity-95"
                        >
                          <Wind className="h-3.5 w-3.5" />
                          <span>Tap to Blow Out</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCardOpen(true)}
                      className="mt-3 w-full rounded-2xl bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] px-4 py-2 text-xs font-bold text-white shadow-md"
                    >
                      Open Birthday Letter 💌
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}

      {/* Subtle Nostril Candle Coordinate Calibrator (for fine-tuning friend-photo-4.png) */}
      {opened && (
        <div className="fixed bottom-4 right-4 z-30">
          <button
            type="button"
            onClick={() => setCalibratorOpen((v) => !v)}
            title="Fine-tune nostril candle coordinates"
            className="flex items-center gap-1.5 rounded-full border border-white/70 bg-white/40 px-3 py-1.5 text-[11px] font-semibold text-[#4A2B5F] shadow-sm backdrop-blur-xl hover:bg-white/65"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#9333EA]" />
            <span>Calibrate Candles</span>
          </button>

          {calibratorOpen && (
            <div className="vellum-card mt-2 w-64 rounded-2xl p-3.5 text-left text-[11px]">
              <p className="font-semibold text-[#2C163E]">
                Nostril Coordinates (friend-photo-4.png)
              </p>
              <div className="mt-2 space-y-2">
                {['left', 'right'].map((side) => (
                  <div key={side} className="space-y-1">
                    <span className="font-semibold uppercase tracking-wider text-[#7B5998]">
                      {side} nostril (x: {nostrilCoords[side].x.toFixed(3)}, y:{' '}
                      {nostrilCoords[side].y.toFixed(3)})
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="range"
                        min="-0.45"
                        max="0.45"
                        step="0.005"
                        value={nostrilCoords[side].x}
                        onChange={(e) =>
                          setNostrilCoords((prev) => ({
                            ...prev,
                            [side]: { ...prev[side], x: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-[#8B5FA8]"
                      />
                      <input
                        type="range"
                        min="-0.45"
                        max="0.45"
                        step="0.005"
                        value={nostrilCoords[side].y}
                        onChange={(e) =>
                          setNostrilCoords((prev) => ({
                            ...prev,
                            [side]: { ...prev[side], y: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-[#D8B15A]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D Blooming ASCII Lilies & Colorful Fireworks Finale */}
      <AsciiLiliesFireworksOverlay
        active={liliesOpen}
        showCloseButton={!cardOpen}
        onClose={() => setLiliesOpen(false)}
      />

      {/* 3D Blooming ASCII Rose Finale (still accessible from birthday card) */}
      <AsciiRoseOverlay
        active={roseOpen}
        showCloseButton={!cardOpen}
        onClose={() => setRoseOpen(false)}
      />

      {/* Final Heartfelt Birthday Message Card */}
      <HeartfeltMessageCard
        isOpen={cardOpen}
        onClose={() => {
          setCardOpen(false);
          setRoseOpen(false);
          setLiliesOpen(false);
        }}
        onViewLilies={() => {
          setCardOpen(false);
          setRoseOpen(false);
          setLiliesOpen(true);
        }}
        onViewRose={() => {
          setCardOpen(false);
          setLiliesOpen(false);
          setRoseOpen(true);
        }}
        onReplay={handleReplay}
      />
    </div>
  );
}
