import confetti from 'canvas-confetti';

const GLITTER_PALETTE = [
  '#FF85C0', // Pink glitter
  '#D8B4FE', // Lavender shimmer
  '#FDE047', // Warm gold
  '#BAE6FD', // Ice diamond
  '#FFFFFF', // Pure sparkle
  '#A855F7', // Vivid orchid
];

let popAudioCtx = null;

function playSoftPopSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!popAudioCtx) popAudioCtx = new AudioCtx();
    if (popAudioCtx.state === 'suspended') {
      popAudioCtx.resume().catch(() => {});
    }

    const now = popAudioCtx.currentTime;

    // Quick soft bubble pop
    const osc = popAudioCtx.createOscillator();
    const gain = popAudioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.075);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(popAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.085);

    // Subtle shimmering chime overtone
    const chime = popAudioCtx.createOscillator();
    const cGain = popAudioCtx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(1180 + Math.random() * 240, now + 0.02);
    cGain.gain.setValueAtTime(0.05, now + 0.02);
    cGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
    chime.connect(cGain);
    cGain.connect(popAudioCtx.destination);
    chime.start(now + 0.02);
    chime.stop(now + 0.25);
  } catch {
    // Ignore Web Audio errors
  }
}

/**
 * Fires a cascading glitter spill directly from the popped balloon's screen coordinates.
 */
export function triggerBalloonGlitterSpill(clientX, clientY, accentHex) {
  playSoftPopSound();

  const x = Math.min(0.95, Math.max(0.05, (clientX ?? window.innerWidth / 2) / window.innerWidth));
  const y = Math.min(0.95, Math.max(0.05, (clientY ?? window.innerHeight / 2) / window.innerHeight));
  const colors = accentHex ? [accentHex, ...GLITTER_PALETTE] : GLITTER_PALETTE;

  // Initial radial pop burst
  confetti({
    particleCount: 38,
    spread: 110,
    startVelocity: 24,
    gravity: 0.95,
    scalar: 0.72,
    ticks: 95,
    shapes: ['star', 'circle'],
    origin: { x, y },
    colors,
    disableForReducedMotion: true,
  });

  // Secondary cascading glitter shower spilling downward
  setTimeout(() => {
    confetti({
      particleCount: 28,
      angle: 270,
      spread: 68,
      startVelocity: 12,
      gravity: 0.72,
      drift: (Math.random() - 0.5) * 0.8,
      scalar: 0.55,
      ticks: 115,
      shapes: ['circle', 'star'],
      origin: { x, y: Math.min(0.96, y + 0.02) },
      colors,
      disableForReducedMotion: true,
    });
  }, 55);
}
