import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

// ============================================================================
// 3D Blooming ASCII Rose (ported from nam3surnam33uxui/ascii-rose-animation)
// Phases over 20s loop:
//   0.0 -  3.2s  gather  (particles spiral inward to form stem & bud)
//   3.2 - 10.0s  bloom   (38 golden-angle petals unfold while camera orbits)
//  10.0 - 16.2s  glow    (light sweep across full bloom + falling petals)
//  16.2 - 20.0s  embers  (dissolves upward into glowing embers, then loops)
// ============================================================================

const CHARS = ".,:;'`-~+=/|ox?*X#%&8@$HBMW";
const SPARK_CHARS = ['.', ',', "'", '+', '*'];
const COLS = 128;
const ROWS = 68;
const DUR = 20.0;
const KP = 38;
const GA = 2.399963;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function sst(x) {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
}

function sst5(x) {
  const c = clamp(x, 0, 1);
  return c * c * c * (c * (6 * c - 15) + 10);
}

// Deterministic seeded PRNG (mulberry32)
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lerpPalette(l, stops, vals) {
  const x = clamp(l, stops[0], stops[stops.length - 1]);
  for (let i = 0; i < stops.length - 1; i++) {
    if (x <= stops[i + 1]) {
      const f = (x - stops[i]) / (stops[i + 1] - stops[i] + 1e-6);
      return vals[i] + (vals[i + 1] - vals[i]) * f;
    }
  }
  return vals[vals.length - 1];
}

const RL = [0, 0.18, 0.42, 0.70, 1.0, 1.25];
const RR = [0.12, 0.40, 0.82, 1.0, 1.0, 1.0];
const RG = [0.00, 0.02, 0.08, 0.30, 0.72, 0.93];
const RB = [0.04, 0.11, 0.26, 0.50, 0.82, 0.96];

function normVec(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

const KEYL = normVec([-0.45, 0.62, 0.64]);
const FILL = normVec([0.75, -0.25, 0.35]);
const RIML = normVec([0.15, 0.55, -0.82]);
const HALF = normVec([KEYL[0], KEYL[1], KEYL[2] + 1.0]);

function shade(nr, nu, nv, ao, edge, depth, sweep) {
  const d = Math.max(0, nr * KEYL[0] + nu * KEYL[1] + nv * KEYL[2]);
  const f = Math.max(0, nr * FILL[0] + nu * FILL[1] + nv * FILL[2]) * 0.22;
  const rDot = Math.max(0, nr * RIML[0] + nu * RIML[1] + nv * RIML[2]);
  const rim = rDot * rDot * 0.45;
  const hDot = Math.max(0, nr * HALF[0] + nu * HALF[1] + nv * HALF[2]);
  const sp = Math.pow(hDot, 38) * 0.85;
  const fog = 0.80 + 0.20 * sst((depth + 1.3) / 2.6);
  const raw = (ao * (0.04 + 0.96 * d + f) + rim * 0.8 + sp * 0.6 + 0.42 * edge + 0.55 * sweep * (0.3 + d)) * fog;
  return 0.88 * (1 - Math.exp(-1.7 * raw));
}

function buildSceneData() {
  const rng = makeRng(42);
  const tintRng = makeRng(9);
  const petalTints = Array.from({ length: KP }, () => 0.72 + 0.56 * tintRng());

  const gauss = () => {
    const u = Math.max(1e-6, rng());
    const v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  // Precompute petal metadata & sample points
  const petals = [];
  for (let k = 0; k < KP; k++) {
    const f = k / (KP - 1);
    const nu = 10 + Math.floor(20 * f);
    const nv = 8 + Math.floor(15 * f);
    const ca = Math.cos(k * GA);
    const sa = Math.sin(k * GA);
    const pts = [];
    for (let i = 0; i < nu; i++) {
      const u = nu === 1 ? 0 : -1 + (2 * i) / (nu - 1);
      for (let j = 0; j < nv; j++) {
        const v = nv === 1 ? 0 : j / (nv - 1);
        const dirLen = Math.hypot(gauss(), gauss(), gauss()) || 1;
        const dist = 2.6 + rng() * 3.9;
        const svx = (gauss() / dirLen) * dist;
        const svy = (gauss() / dirLen) * dist;
        const svz = (gauss() / dirLen) * dist * 0.7;
        const edge = Math.max(sst((v - 0.78) / 0.22), 0.7 * sst((Math.abs(u) - 0.85) / 0.15));
        pts.push({
          u,
          v,
          dly: 1.25 * (1 - f) + 0.55 * rng(),
          edge,
          svx,
          svy,
          svz,
          sw: 1.5 + rng() * 3.5,
          dx: gauss() * 0.9,
          dy: gauss() * 0.9,
          dz: 2.0 + rng() * 2.2,
          key: rng(),
          aoBase: (0.08 + 0.92 * sst(v * 1.25)) * (0.45 + 0.55 * Math.pow(f, 0.7)) * (0.82 + 0.18 * (1 - Math.abs(u))) * petalTints[k],
        });
      }
    }
    petals.push({ k, f, nu, nv, ca, sa, pts });
  }

  // Stem & leaves
  const staticPts = [];
  const pushStatic = (px, py, pz, nx, ny, nz, dly, ao) => {
    const dLen = Math.hypot(gauss(), gauss(), gauss()) || 1;
    const dist = 2.6 + rng() * 3.9;
    staticPts.push({
      px,
      py,
      pz,
      nx,
      ny,
      nz,
      dly,
      ao,
      svx: (gauss() / dLen) * dist,
      svy: (gauss() / dLen) * dist,
      svz: (gauss() / dLen) * dist * 0.7,
      sw: 1.5 + rng() * 3.5,
      dx: gauss() * 0.9,
      dy: gauss() * 0.9,
      dz: 2.0 + rng() * 2.2,
      key: rng(),
      zlow: pz,
    });
  };

  for (let i = 0; i < 62; i++) {
    const s = i / 61;
    const cx = 0.16 * Math.sin(s * 3.1 + 0.4);
    const cy = 0.10 * Math.sin(s * 2.3 + 1.1);
    const cz = -0.10 - 3.4 * s;
    const rad = 0.060 + 0.012 * s;
    for (let j = 0; j < 7; j++) {
      const a = (j / 7) * Math.PI * 2;
      pushStatic(
        cx + rad * Math.cos(a),
        cy + rad * Math.sin(a),
        cz,
        Math.cos(a),
        Math.sin(a),
        0,
        0.8 * (1 - s),
        0.82
      );
    }
  }

  [
    { side: 1, z0: -1.30, size: 0.62, k: 0 },
    { side: -1, z0: -2.05, size: 0.55, k: 1 },
  ].forEach(({ side, z0, size, k }) => {
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      const w = size * 0.30 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.9);
      const ax = side * (0.12 + size * 0.95 * u);
      for (let j = 0; j < 7; j++) {
        const v = -1 + (2 * j) / 6;
        const py = w * v;
        const pz = z0 + 0.75 * size * u - 0.45 * size * u * u + 0.16 * v * v * (w / (size * 0.30 + 1e-6));
        pushStatic(ax, py, pz, 0.1 * side, -0.25 * v, 0.95, 0.55 + 0.25 * k + 0.35 * rng(), 0.92);
      }
    }
  });

  // Falling petals
  const falling = Array.from({ length: 14 }, (_, j) => ({
    ts: 9.6 + 0.48 * j + 0.2 * rng(),
    az0: rng() * Math.PI * 2,
    rad: 0.55 + rng() * 0.5,
    z0: 0.25 + rng() * 0.5,
    sway: 0.2 + rng() * 0.4,
    ph: rng() * Math.PI * 2,
    vz: 0.38 + rng() * 0.18,
    swirl: 0.25 + rng() * 0.45,
    rot0: rng() * Math.PI * 2,
    rotw: (rng() - 0.5) * 4.5,
  }));

  // Floating embers
  const embers = Array.from({ length: 160 }, () => ({
    x: rng(),
    y: rng(),
    v: 0.02 + rng() * 0.055,
    ph: rng() * Math.PI * 2,
    s: 0.5 + rng() * 0.5,
  }));

  return { petals, staticPts, falling, embers };
}

export default function AsciiRoseOverlay({ active, showCloseButton = false, onClose }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const scene = buildSceneData();

    const zBuf = new Float32Array(COLS * ROWS);
    const lumBuf = new Float32Array(COLS * ROWS);
    const kindBuf = new Uint8Array(COLS * ROWS); // 0 = rose, 1 = stem/leaf, 2 = ember

    let rafId;
    const startTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const plot = (sx, su, sd, lum, kind, cx, cy, scalePx) => {
      const ci = Math.floor(cx + sx * scalePx);
      const ri = Math.floor(cy - su * scalePx * 0.58);
      if (ci < 0 || ci >= COLS || ri < 0 || ri >= ROWS) return;
      if (lum <= 0.02) return;
      const idx = ri * COLS + ci;
      if (sd >= zBuf[idx]) {
        zBuf[idx] = sd;
        lumBuf[idx] = lum;
        kindBuf[idx] = kind;
      }
    };

    const render = (now) => {
      const rawT = (now - startTime) / 1000 + 3.8;
      const t = rawT % DUR;

      const w = window.innerWidth;
      const h = window.innerHeight;

      // Clear with deep velvet rose-night backdrop
      ctx.fillStyle = '#08070A';
      ctx.fillRect(0, 0, w, h);

      zBuf.fill(-1e9);
      lumBuf.fill(0);
      kindBuf.fill(0);

      const az = 0.9 + 0.27 * t;
      const el = ((20 + 30 * sst((t - 2.8) / 7.5) + 2.0 * Math.sin(t * 0.4)) * Math.PI) / 180;
      const ca = Math.cos(az);
      const sa = Math.sin(az);
      const ce = Math.cos(el);
      const se = Math.sin(el);

      const op = sst5((t - 3.0) / 7.0) * 0.9 + (t > 10 ? 0.015 * Math.sin(t * 1.3) : 0);
      const scale = 0.62 + 0.38 * sst((t - 2.4) / 8.0);
      const sweepPos = ((t - 10.0) / 2.6) % 1.0;
      const sweepOn = sst((t - 9.6) / 0.6) * (1 - sst((t - 15.8) / 0.6));

      const scalePx = Math.min(COLS * 0.30, ROWS * 0.52);
      const cx = COLS * 0.5;
      const cy = ROWS * 0.42;

      // 1. Rose petals
      for (let pk = 0; pk < scene.petals.length; pk++) {
        const pet = scene.petals[pk];
        const f = pet.f;
        const ok = sst5(clamp(op * 1.7 - 0.7 * (1 - f), 0, 1));
        const amt = 0.15 + 0.85 * Math.pow(f, 0.9);
        const phi0c = ((4 + 10 * f) * Math.PI) / 180;
        const phi0o = ((8 + 44 * Math.pow(f, 1.2)) * Math.PI) / 180;
        const kap = 1.25 - 0.75 * f * ok;
        const L = 0.45 + 0.60 * Math.pow(f, 0.9);

        for (let pi = 0; pi < pet.pts.length; pi++) {
          const p = pet.pts[pi];
          const e = sst5((t - 0.15 - p.dly * 0.75) / 1.25);
          if (e <= 0.01) continue;
          if (p.key >= 0.06 + 0.94 * Math.pow(e, 0.7)) continue;

          const phi = phi0c + (phi0o - phi0c) * ok * amt + 0.55 * (0.2 + f) * ok * p.v * p.v;
          const rv = Math.sin(phi) * L * p.v * 0.78;
          const hv = Math.cos(phi) * L * p.v * 0.82;
          const wv = L * (0.45 + 0.12 * f) * Math.pow(Math.sin(Math.PI * (0.10 + 0.86 * p.v)), 0.75) * (1 + 0.25 * p.v);
          const lat = (wv * Math.sin(kap * p.u)) / kap;
          const wrap = (wv * (1 - Math.cos(kap * p.u))) / kap;
          const rho = 0.015 + 0.10 * f + rv - Math.cos(phi) * wrap;
          const pzBase = -0.10 * f + hv + Math.sin(phi) * wrap + 0.018 * L * Math.sin(6 * p.u + 3 * pet.k) * p.v * p.v * ok;

          const px0 = rho * pet.ca - lat * pet.sa;
          const py0 = rho * pet.sa + lat * pet.ca;

          const td = 16.2 + 2.2 * p.key;
          const dd = sst((t - td) / 1.1);
          const fade = Math.pow(e, 1.4) * Math.pow(1 - dd, 1.2);
          if (fade <= 0.015) continue;

          const ang = (1 - e) * p.sw;
          const ox0 = (1 - e) * p.svx;
          const oy0 = (1 - e) * p.svy;
          const oz0 = (1 - e) * p.svz;
          const rx = Math.cos(ang) * ox0 - Math.sin(ang) * oy0;
          const ry = Math.sin(ang) * ox0 + Math.cos(ang) * oy0;

          const X = (px0 + rx + dd * p.dx) * scale;
          const Y = (py0 + ry + dd * p.dy) * scale;
          const Z = (pzBase + oz0 + dd * p.dz) * scale;

          const x1 = ca * X - sa * Y;
          const y1 = sa * X + ca * Y;
          const sx = x1;
          const su = -se * y1 + ce * Z;
          const sd = ce * y1 + se * Z;

          // Approximate normal outward from petal radial direction
          const nr0 = pet.ca * Math.cos(phi) + lat * 0.25 * -pet.sa;
          const ny0 = pet.sa * Math.cos(phi) + lat * 0.25 * pet.ca;
          const nz0 = Math.sin(phi);
          const nx1 = ca * nr0 - sa * ny0;
          const ny1 = sa * nr0 + ca * ny0;
          const nu = -se * ny1 + ce * nz0;
          const nvRaw = ce * ny1 + se * nz0;
          const flip = nvRaw < 0 ? -1 : 1;

          const sweepArg = ((sx * 0.7 + su * 0.7) + 1.4) / 2.8 - (sweepPos * 1.4 - 0.2);
          const sweep = Math.exp(-Math.pow(sweepArg / 0.10, 2)) * sweepOn;
          const boost = 1 + 1.6 * (1 - e) * e * 4 + 2.0 * dd * (1 - dd) * 4;
          const ao = p.aoBase * (0.45 + 0.55 * sst((pzBase + 0.15) / 0.9));
          const lum = shade(nx1 * flip, nu * flip, nvRaw * flip, ao, p.edge, sd, sweep) * fade * boost;

          plot(sx, su, sd, lum, 0, cx, cy, scalePx);
        }
      }

      // 2. Stem & leaves
      for (let i = 0; i < scene.staticPts.length; i++) {
        const s = scene.staticPts[i];
        const es = sst5((t - 0.15 - s.dly * 0.8) / 1.25);
        if (es <= 0.01 || s.key >= 0.06 + 0.94 * Math.pow(es, 0.7)) continue;
        const dds = sst((t - (16.2 + 2.2 * s.key)) / 1.1);
        const fade = Math.pow(es, 1.4) * Math.pow(1 - dds, 1.2) * (1 - sst((-s.zlow - 2.3) / 1.0));
        if (fade <= 0.015) continue;

        const ang = (1 - es) * s.sw;
        const ox0 = (1 - es) * s.svx;
        const oy0 = (1 - es) * s.svy;
        const oz0 = (1 - es) * s.svz;
        const rx = Math.cos(ang) * ox0 - Math.sin(ang) * oy0;
        const ry = Math.sin(ang) * ox0 + Math.cos(ang) * oy0;

        const X = s.px + rx + dds * s.dx;
        const Y = s.py + ry + dds * s.dy;
        const Z = s.pz + oz0 + dds * s.dz;
        const x1 = ca * X - sa * Y;
        const y1 = sa * X + ca * Y;
        const sx = x1;
        const su = -se * y1 + ce * Z;
        const sd = ce * y1 + se * Z;

        const nx1 = ca * s.nx - sa * s.ny;
        const ny1 = sa * s.nx + ca * s.ny;
        const nu = -se * ny1 + ce * s.nz;
        const nvRaw = ce * ny1 + se * s.nz;
        const flip = nvRaw < 0 ? -1 : 1;
        const lum = shade(nx1 * flip, nu * flip, nvRaw * flip, s.ao, 0, sd, 0) * 0.92 * fade * (1 + 1.4 * (1 - es) * es * 4);

        plot(sx, su, sd, lum, 1, cx, cy, scalePx);
      }

      // 3. Falling petals
      for (let i = 0; i < scene.falling.length; i++) {
        const pt = scene.falling[i];
        const u = t - pt.ts;
        if (u < 0 || u > 6.5) continue;
        const al = sst(u / 0.3) * (1 - sst((u - 5.1) / 1.4)) * (1 - sst((t - 16.0) / 0.8));
        if (al <= 0.02) continue;

        const aa = pt.az0 + pt.swirl * u;
        const rr = pt.rad * (1 + 0.35 * (u / 6.5)) + pt.sway * Math.sin(u * 2.1 + pt.ph) * 0.35;
        const bx = rr * Math.cos(aa);
        const by = rr * Math.sin(aa);
        const bz = pt.z0 - pt.vz * u - 0.06 * u * u;
        const rot = pt.rot0 + pt.rotw * u;

        for (let a = -2; a <= 2; a++) {
          for (let b = -2; b <= 2; b++) {
            const lx = a * 0.065;
            const ly = b * 0.055;
            const X = (bx + lx * Math.cos(rot) - ly * Math.sin(rot)) * scale;
            const Y = (by + lx * Math.sin(rot) + ly * Math.cos(rot)) * scale;
            const Z = bz * scale;
            const x1 = ca * X - sa * Y;
            const y1 = sa * X + ca * Y;
            plot(x1, -se * y1 + ce * Z, ce * y1 + se * Z, al * 0.92, 0, cx, cy, scalePx);
          }
        }
      }

      // 4. Rising embers
      const emStrength = 0.58 * sst((t - 0.2) / 1.0) * (0.6 + 0.4 * sst((t - 3) / 3));
      for (let i = 0; i < scene.embers.length; i++) {
        const em = scene.embers[i];
        const y = ((em.y - em.v * t) % 1 + 1) % 1;
        const x = em.x + 0.02 * Math.sin(t * 0.7 + em.ph);
        const ci = Math.floor(x * COLS);
        const ri = Math.floor(y * ROWS);
        if (ci < 0 || ci >= COLS || ri < 0 || ri >= ROWS) continue;
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 3.0 + em.ph * 3), 2);
        const elum = emStrength * em.s * (0.25 + 0.75 * tw);
        const idx = ri * COLS + ci;
        if (elum > lumBuf[idx] * 0.9) {
          lumBuf[idx] = elum;
          kindBuf[idx] = 2;
        }
      }

      // Draw crisp glowing ASCII cells centered on screen
      const cellW = Math.max(6, Math.min(10, w / COLS));
      const cellH = Math.max(9, Math.min(13, h / ROWS));
      const drawW = cellW * COLS;
      const drawH = cellH * ROWS;
      const ox = (w - drawW) * 0.5;
      const oy = (h - drawH) * 0.5;

      ctx.font = `700 ${Math.round(cellH * 0.96)}px Consolas, "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = 0; r < ROWS; r++) {
        const py = oy + (r + 0.5) * cellH;
        for (let c = 0; c < COLS; c++) {
          const idx = r * COLS + c;
          const l = lumBuf[idx];
          if (l < 0.035) continue;

          const px = ox + (c + 0.5) * cellW;
          const kind = kindBuf[idx];

          if (kind === 2) {
            const ch = SPARK_CHARS[Math.min(4, Math.floor(l * 5))];
            const glow = Math.min(255, Math.round(l * 360));
            ctx.shadowBlur = 8;
            ctx.shadowColor = 'rgba(255, 184, 152, 0.85)';
            ctx.fillStyle = `rgb(${glow}, ${Math.round(glow * 0.72)}, ${Math.round(glow * 0.6)})`;
            ctx.fillText(ch, px, py);
          } else {
            const ch = CHARS[Math.min(CHARS.length - 1, Math.floor(clamp(l * 1.15, 0, 1.15) * (CHARS.length - 1)))];
            let rv = lerpPalette(l * 1.18 + 0.04, RL, RR);
            let gv = lerpPalette(l * 1.18 + 0.04, RL, RG);
            let bv = lerpPalette(l * 1.18 + 0.04, RL, RB);
            if (kind === 1) {
              rv *= 0.82;
              gv *= 0.58;
              bv *= 1.0;
            }
            const ri = Math.min(255, Math.round(rv * 255));
            const gi = Math.min(255, Math.round(gv * 255));
            const bi = Math.min(255, Math.round(bv * 255));
            ctx.shadowBlur = l > 0.42 ? 11 : 0;
            if (l > 0.42) {
              ctx.shadowColor = kind === 1 ? 'rgba(192, 132, 252, 0.8)' : 'rgba(255, 120, 175, 0.85)';
            }
            ctx.fillStyle = `rgb(${ri}, ${gi}, ${bi})`;
            ctx.fillText(ch, px, py);
          }
        }
      }
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7 }}
          className="fixed inset-0 z-[35] overflow-hidden bg-[#08070A]"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Subtle top caption */}
          <p className="pointer-events-none fixed inset-x-0 top-5 text-center text-[11px] font-semibold uppercase tracking-[0.34em] text-[#FBCFE8]/75">
            A Blooming Rose For You 🌹
          </p>

          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              className="fixed right-4 top-4 z-40 flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
            >
              <X className="h-3.5 w-3.5" />
              <span>Back to Cake</span>
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
