import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

// ============================================================================
// 3D Blooming ASCII Lilies & Colorful Celebration Fireworks
// Timeline over 20s loop:
//   0.0 -  2.0s  gather     (particles spiral into stems, leaves & lily buds)
//   2.0 -  5.8s  bloom      (3 six-petaled lilies unfold sequentially with golden stamens)
//   5.8 -  7.2s  shimmer    (light sweep across full bloom + rising stardust)
//   5.8 - 18.8s  fireworks  (vivid multi-ring ASCII rockets & bursts celebrate around the lilies)
//  18.8 - 20.0s  fade       (softly settles & loops cleanly)
// ============================================================================

const CHARS = ".,:;'`-~+=/|ox?*X#%&8@$HBMW";
const SPARK_CHARS = ['.', ',', "'", '+', '*', 'o', 'x'];
const COLS = 128;
const ROWS = 68;
const DUR = 20.0;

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

function normVec(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function lerpStops(x, stops, vals) {
  const c = clamp(x, stops[0], stops[stops.length - 1]);
  for (let i = 0; i < stops.length - 1; i++) {
    if (c <= stops[i + 1]) {
      const f = (c - stops[i]) / (stops[i + 1] - stops[i] + 1e-6);
      return vals[i] + (vals[i + 1] - vals[i]) * f;
    }
  }
  return vals[vals.length - 1];
}

function hsvToRgb(h, s, v) {
  const hh = ((h % 1) + 1) % 1;
  const i = Math.floor(hh * 6);
  const f = hh * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: return [v, t, p];
    case 1: return [q, v, p];
    case 2: return [p, v, t];
    case 3: return [p, q, v];
    case 4: return [t, p, v];
    default: return [v, p, q];
  }
}

const KEYL = normVec([-0.42, 0.65, 0.62]);
const FILL = normVec([0.72, -0.25, 0.38]);
const RIML = normVec([0.12, 0.55, -0.82]);
const HALF = normVec([KEYL[0], KEYL[1], KEYL[2] + 1.0]);

function shade(nx, ny, nz, ao, edge, depth, sweep) {
  const d = Math.max(0, nx * KEYL[0] + ny * KEYL[1] + nz * KEYL[2]);
  const f = Math.max(0, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]) * 0.28;
  const rDot = Math.max(0, nx * RIML[0] + ny * RIML[1] + nz * RIML[2]);
  const rim = rDot * rDot * 0.48;
  const hDot = Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]);
  const sp = Math.pow(hDot, 28) * 0.72;
  const fog = 0.82 + 0.18 * sst((depth + 1.5) / 3.0);
  const raw =
    (ao * (0.12 + 0.88 * d + f) +
      rim * 0.72 +
      sp * 0.55 +
      0.34 * edge +
      0.5 * sweep * (0.35 + d)) *
    fog;
  return 0.92 * (1 - Math.exp(-1.75 * raw));
}

// Rotate local lily coordinates by tilt around X then yaw around Z
function orientPoint(lx, ly, lz, tiltX, yawZ) {
  const cx = Math.cos(tiltX);
  const sx = Math.sin(tiltX);
  const y1 = ly * cx - lz * sx;
  const z1 = ly * sx + lz * cx;
  const x1 = lx;

  const cz = Math.cos(yawZ);
  const sz = Math.sin(yawZ);
  return [x1 * cz - y1 * sz, x1 * sz + y1 * cz, z1];
}

// Palette for stargazer pearl/blush/lavender lilies
const L_STOPS = [0, 0.22, 0.5, 0.78, 1.0, 1.25];
const L_R = [0.22, 0.55, 0.86, 0.98, 1.0, 1.0];
const L_G = [0.16, 0.36, 0.72, 0.88, 0.96, 1.0];
const L_B = [0.34, 0.62, 0.92, 0.98, 1.0, 1.0];

// Warm blush stripe along the center of each lily petal
const S_R = [0.42, 0.82, 0.98, 1.0, 1.0];
const S_G = [0.12, 0.28, 0.52, 0.76, 0.92];
const S_B = [0.30, 0.54, 0.78, 0.92, 0.98];

function buildLilyBouquet() {
  const rng = makeRng(2027);
  const gauss = () => {
    const u = Math.max(1e-6, rng());
    const v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  // Three lilies: center hero + left companion + right companion
  const flowers = [
    {
      cx: 0.0,
      cy: 0.05,
      cz: 0.35,
      scale: 1.08,
      tiltX: -0.22,
      yawZ: 0.15,
      bloomDelay: 0.0,
      stemBaseX: 0.0,
      stemBaseY: 0.0,
      tint: 0, // pearl-blush
    },
    {
      cx: -1.32,
      cy: 0.25,
      cz: -0.22,
      scale: 0.86,
      tiltX: -0.34,
      yawZ: 0.78,
      bloomDelay: 0.85,
      stemBaseX: -0.18,
      stemBaseY: 0.04,
      tint: 1, // soft lavender
    },
    {
      cx: 1.32,
      cy: 0.12,
      cz: -0.3,
      scale: 0.84,
      tiltX: -0.3,
      yawZ: -0.72,
      bloomDelay: 1.35,
      stemBaseX: 0.16,
      stemBaseY: -0.04,
      tint: 2, // rosy cream
    },
  ];

  const petals = [];
  const stamens = [];
  const stems = [];

  const makeScatter = () => {
    const dl = Math.hypot(gauss(), gauss(), gauss()) || 1;
    const dist = 2.6 + rng() * 3.6;
    return {
      svx: (gauss() / dl) * dist,
      svy: (gauss() / dl) * dist,
      svz: (gauss() / dl) * dist * 0.65,
      sw: 1.4 + rng() * 3.2,
      key: rng(),
    };
  };

  flowers.forEach((fl, fi) => {
    // 6 graceful lily tepals (alternating slightly inner/outer for realism)
    for (let p = 0; p < 6; p++) {
      const isOuter = p % 2 === 0;
      const baseAngle = (p * Math.PI) / 3 + fi * 0.35;
      const ca = Math.cos(baseAngle);
      const sa = Math.sin(baseAngle);
      const nu = 15;
      const nv = 17;
      const pts = [];

      for (let i = 0; i < nu; i++) {
        const u = -1 + (2 * i) / (nu - 1);
        for (let j = 0; j < nv; j++) {
          const v = j / (nv - 1);
          const edge = Math.max(
            sst((v - 0.82) / 0.18),
            0.65 * sst((Math.abs(u) - 0.82) / 0.18)
          );
          const isStripe = Math.exp(-Math.pow(u / 0.28, 2)) * (1 - sst((v - 0.88) / 0.12));
          pts.push({
            u,
            v,
            edge,
            isStripe,
            dly: fl.bloomDelay * 0.35 + (1 - v) * 0.35 + 0.45 * rng(),
            ...makeScatter(),
          });
        }
      }

      petals.push({ fl, fi, isOuter, ca, sa, baseAngle, pts });
    }

    // 6 golden stamens arching out of each lily's throat
    for (let s = 0; s < 6; s++) {
      const ang = (s * Math.PI) / 3 + Math.PI / 6 + fi * 0.2;
      const archPts = [];
      for (let k = 0; k < 10; k++) {
        const t = k / 9;
        archPts.push({ t, isTip: k >= 8, ...makeScatter() });
      }
      stamens.push({ fl, ang, archPts });
    }

    // Central pistil
    const pistilPts = [];
    for (let k = 0; k < 11; k++) {
      const t = k / 10;
      pistilPts.push({ t, isTip: k >= 9, ...makeScatter() });
    }
    stamens.push({ fl, ang: 0, isPistil: true, archPts: pistilPts });

    // Curved stem from bouquet base to flower receptacle
    const stemSteps = 44;
    for (let i = 0; i < stemSteps; i++) {
      const s = i / (stemSteps - 1);
      const bx = fl.stemBaseX + (fl.cx - fl.stemBaseX) * Math.pow(s, 0.82);
      const by = fl.stemBaseY + (fl.cy - fl.stemBaseY) * s + 0.08 * Math.sin(s * Math.PI);
      const bz = -2.35 + (fl.cz - 0.08 + 2.35) * s;
      const rad = 0.048 - 0.01 * s;
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * Math.PI * 2;
        stems.push({
          px: bx + rad * Math.cos(a),
          py: by + rad * Math.sin(a),
          pz: bz,
          nx: Math.cos(a),
          ny: Math.sin(a),
          nz: 0.15,
          dly: 0.45 * (1 - s) + 0.25 * rng(),
          ...makeScatter(),
        });
      }
    }

    // Two slender lanceolate lily leaves per stem
    [-1, 1].forEach((side, li) => {
      const zAttach = -1.55 + li * 0.42 + fi * 0.12;
      const sAttach = clamp((zAttach + 2.35) / (fl.cz + 2.35), 0.15, 0.78);
      const ax0 = fl.stemBaseX + (fl.cx - fl.stemBaseX) * Math.pow(sAttach, 0.82);
      const ay0 = fl.stemBaseY + (fl.cy - fl.stemBaseY) * sAttach;
      const leafLen = 0.72 + (li === 0 ? 0.12 : 0);

      for (let i = 0; i < 15; i++) {
        const u = i / 14;
        const width = 0.14 * Math.sin(Math.PI * Math.pow(u, 0.78));
        const lx = ax0 + side * leafLen * u;
        const lz = zAttach + 0.52 * u - 0.4 * u * u;
        for (let j = 0; j < 5; j++) {
          const v = -1 + (2 * j) / 4;
          const ly = ay0 + width * v;
          stems.push({
            px: lx,
            py: ly,
            pz: lz + 0.05 * v * v,
            nx: 0.15 * side,
            ny: -0.25 * v,
            nz: 0.94,
            dly: 0.5 + 0.35 * rng(),
            ...makeScatter(),
          });
        }
      }
    });
  });

  // Floating ambient stardust / pollen
  const dust = Array.from({ length: 110 }, () => ({
    x: rng(),
    y: rng(),
    v: 0.015 + rng() * 0.04,
    ph: rng() * Math.PI * 2,
    s: 0.45 + rng() * 0.55,
  }));

  // Colorful celebration fireworks choreography (dense multi-ring bursts!)
  const fireworks = [
    { t0: 5.8,  x: 0.16, y: 0.25, hue: 0.92, sparks: 52, size: 1.15 }, // hot rose-pink
    { t0: 6.6,  x: 0.84, y: 0.23, hue: 0.52, sparks: 56, size: 1.20 }, // electric cyan
    { t0: 7.4,  x: 0.50, y: 0.15, hue: 0.12, sparks: 60, size: 1.28 }, // warm gold
    { t0: 8.3,  x: 0.14, y: 0.44, hue: 0.78, sparks: 48, size: 1.05 }, // royal violet
    { t0: 9.1,  x: 0.86, y: 0.42, hue: 0.05, sparks: 52, size: 1.10 }, // coral orange
    { t0: 10.0, x: 0.30, y: 0.19, hue: 0.38, sparks: 54, size: 1.15 }, // emerald mint
    { t0: 10.8, x: 0.71, y: 0.18, hue: 0.84, sparks: 58, size: 1.22 }, // magenta orchid
    { t0: 11.7, x: 0.20, y: 0.28, hue: 0.14, sparks: 54, size: 1.20 }, // champagne gold
    { t0: 12.5, x: 0.80, y: 0.27, hue: 0.57, sparks: 56, size: 1.18 }, // sky azure
    { t0: 13.4, x: 0.50, y: 0.20, hue: 0.95, sparks: 66, size: 1.32 }, // grand crimson-pink
    { t0: 14.3, x: 0.28, y: 0.30, hue: 0.72, sparks: 52, size: 1.12 }, // lavender glow
    { t0: 15.0, x: 0.72, y: 0.28, hue: 0.10, sparks: 54, size: 1.15 }, // golden amber
    { t0: 16.0, x: 0.48, y: 0.16, hue: 0.46, sparks: 60, size: 1.26 }, // aqua burst
    { t0: 16.8, x: 0.18, y: 0.22, hue: 0.88, sparks: 54, size: 1.18 }, // pink peony
    { t0: 17.2, x: 0.82, y: 0.22, hue: 0.13, sparks: 54, size: 1.18 }, // golden finale
  ].map((fw, idx) => {
    const fr = makeRng(900 + idx * 71);
    const dirs = Array.from({ length: fw.sparks }, (_, si) => {
      const a = (si / fw.sparks) * Math.PI * 2 + (fr() - 0.5) * 0.16;
      const isOuter = si % 2 === 0;
      const spd = (isOuter ? 0.92 + 0.18 * fr() : 0.46 + 0.18 * fr()) * fw.size;
      return {
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        hueOff: isOuter ? (fr() - 0.5) * 0.06 : 0.12 + (fr() - 0.5) * 0.06,
        tw: fr() * Math.PI * 2,
      };
    });
    return { ...fw, dirs };
  });

  return { petals, stamens, stems, dust, fireworks };
}

export default function AsciiLiliesFireworksOverlay({ active, showCloseButton = false, onClose }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const scene = buildLilyBouquet();

    const zBuf = new Float32Array(COLS * ROWS);
    const rBuf = new Uint8ClampedArray(COLS * ROWS);
    const gBuf = new Uint8ClampedArray(COLS * ROWS);
    const bBuf = new Uint8ClampedArray(COLS * ROWS);
    const lBuf = new Float32Array(COLS * ROWS);
    const kindBuf = new Uint8Array(COLS * ROWS); // 0 = lily/stem, 1 = spark/firework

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

    const plot = (ci, ri, sd, lum, rr, gg, bb, kind = 0) => {
      if (ci < 0 || ci >= COLS || ri < 0 || ri >= ROWS || lum <= 0.025) return;
      const idx = ri * COLS + ci;
      if (kind === 1) {
        // Additive / priority for glowing firework sparks over background
        if (lum >= lBuf[idx] * 0.85) {
          lBuf[idx] = Math.min(1.2, lum);
          rBuf[idx] = Math.min(255, Math.round(rr));
          gBuf[idx] = Math.min(255, Math.round(gg));
          bBuf[idx] = Math.min(255, Math.round(bb));
          kindBuf[idx] = 1;
        }
        return;
      }
      if (sd >= zBuf[idx]) {
        zBuf[idx] = sd;
        lBuf[idx] = lum;
        rBuf[idx] = Math.min(255, Math.round(rr));
        gBuf[idx] = Math.min(255, Math.round(gg));
        bBuf[idx] = Math.min(255, Math.round(bb));
        kindBuf[idx] = 0;
      }
    };

    const render = () => {
      const rawT = Math.max(0, (performance.now() - startTime) / 1000);
      const t = rawT % DUR;

      const w = window.innerWidth;
      const h = window.innerHeight;

      ctx.fillStyle = '#070612';
      ctx.fillRect(0, 0, w, h);

      zBuf.fill(-1e9);
      lBuf.fill(0);
      kindBuf.fill(0);

      // Gentle camera orbit around the lily bouquet
      const az = 0.25 * Math.sin(t * 0.38);
      const el = ((16 + 10 * sst((t - 2.0) / 6.0) + 1.8 * Math.sin(t * 0.45)) * Math.PI) / 180;
      const ca = Math.cos(az);
      const sa = Math.sin(az);
      const ce = Math.cos(el);
      const se = Math.sin(el);

      const scalePx = Math.min(COLS * 0.21, ROWS * 0.42);
      const cx = COLS * 0.5;
      const cy = ROWS * 0.62;
      const globalFade = 1 - sst((t - 18.8) / 1.15);

      const sweepPos = ((t - 5.4) / 2.6) % 1.0;
      const sweepOn = sst((t - 5.0) / 0.5) * (1 - sst((t - 9.0) / 0.8));

      const project = (X, Y, Z) => {
        const x1 = ca * X - sa * Y;
        const y1 = sa * X + ca * Y;
        const sx = x1;
        const su = -se * y1 + ce * Z;
        const sd = ce * y1 + se * Z;
        return [sx, su, sd];
      };

      // 1. Stems & lanceolate leaves
      for (let i = 0; i < scene.stems.length; i++) {
        const st = scene.stems[i];
        const e = sst5((t - 0.1 - st.dly * 0.85) / 1.45);
        if (e <= 0.015 || st.key >= 0.08 + 0.92 * Math.pow(e, 0.7)) continue;
        const ang = (1 - e) * st.sw;
        const rx = Math.cos(ang) * (1 - e) * st.svx - Math.sin(ang) * (1 - e) * st.svy;
        const ry = Math.sin(ang) * (1 - e) * st.svx + Math.cos(ang) * (1 - e) * st.svy;
        const rz = (1 - e) * st.svz;
        const [sx, su, sd] = project(st.px + rx, st.py + ry, st.pz + rz);
        const lum = shade(st.nx, st.ny, st.nz, 0.84, 0, sd, 0) * Math.pow(e, 1.3) * globalFade;
        const rv = lerpStops(lum, [0, 0.5, 1.0], [18, 52, 118]);
        const gv = lerpStops(lum, [0, 0.5, 1.0], [56, 148, 224]);
        const bv = lerpStops(lum, [0, 0.5, 1.0], [42, 92, 152]);
        plot(Math.floor(cx + sx * scalePx), Math.floor(cy - su * scalePx * 0.58), sd, lum, rv, gv, bv);
      }

      // 2. Three blooming 6-petaled lilies
      for (let pk = 0; pk < scene.petals.length; pk++) {
        const pet = scene.petals[pk];
        const fl = pet.fl;
        const bloom = sst5((t - 1.6 - fl.bloomDelay * 0.75) / 3.0);
        const breathe = t > 5.2 ? 0.028 * Math.sin(t * 1.4 + pet.fi) : 0;
        const openAmt = clamp(bloom + breathe, 0, 1.06);

        const lenBase = (pet.isOuter ? 1.14 : 1.04) * fl.scale;
        const widthBase = (pet.isOuter ? 0.34 : 0.39) * fl.scale;

        // Closed bud -> flared trumpet -> gracefully recurved lily tips
        const openAngle = 0.14 + 0.94 * openAmt;
        const curlAmt = 0.62 * openAmt;

        for (let pi = 0; pi < pet.pts.length; pi++) {
          const p = pet.pts[pi];
          const e = sst5((t - 0.35 - p.dly * 1.1) / 1.45);
          if (e <= 0.015 || p.key >= 0.08 + 0.92 * Math.pow(e, 0.72)) continue;

          const v = p.v;
          const u = p.u;
          // Graceful trumpet profile with recurved outer tips
          const flare = openAngle * Math.pow(v, 0.92) + curlAmt * Math.pow(Math.max(0, v - 0.38) / 0.62, 2.0);
          const r = 0.05 * fl.scale + lenBase * v * Math.sin(flare);
          const z = lenBase * (0.86 * v * Math.cos(flare * 0.72) - 0.14 * Math.pow(v, 2.4) * openAmt);
          const wProfile = widthBase * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.72);
          const lat = u * wProfile;
          // Soft cup curvature across width + delicate wavy edge
          const cup = 0.055 * (1 - u * u) * Math.sin(Math.PI * v) - 0.018 * Math.sin(u * 5 + pet.fi) * v * openAmt;

          const lx = r * pet.ca - lat * pet.sa;
          const ly = r * pet.sa + lat * pet.ca;
          const lz = z + cup;

          const [ox, oy, oz] = orientPoint(lx, ly, lz, fl.tiltX, fl.yawZ);

          const ang = (1 - e) * p.sw;
          const dx = Math.cos(ang) * (1 - e) * p.svx - Math.sin(ang) * (1 - e) * p.svy;
          const dy = Math.sin(ang) * (1 - e) * p.svx + Math.cos(ang) * (1 - e) * p.svy;
          const dz = (1 - e) * p.svz;

          const [sx, su, sd] = project(fl.cx + ox + dx, fl.cy + oy + dy, fl.cz + oz + dz);

          const [nx0, ny0, nz0] = orientPoint(
            pet.ca * Math.cos(flare) * 0.85,
            pet.sa * Math.cos(flare) * 0.85,
            Math.sin(flare) + 0.35,
            fl.tiltX,
            fl.yawZ
          );
          const sweepArg = (sx + su * 0.6 + 1.8) / 3.6 - (sweepPos * 1.3 - 0.15);
          const sweep = Math.exp(-Math.pow(sweepArg / 0.11, 2)) * sweepOn;
          const ao = 0.38 + 0.62 * sst(v * 1.15);
          const boost = 1 + 1.2 * (1 - e) * e * 4;
          const lum = shade(nx0, ny0, nz0, ao, p.edge, sd, sweep) * Math.pow(e, 1.3) * boost * globalFade;

          // Blend pearl/lavender base with delicate blush center stripe
          let rv = lerpStops(lum, L_STOPS, L_R) * 255;
          let gv = lerpStops(lum, L_STOPS, L_G) * 255;
          let bv = lerpStops(lum, L_STOPS, L_B) * 255;
          if (fl.tint === 1) {
            rv *= 0.9;
            gv *= 0.82;
            bv = Math.min(255, bv * 1.06);
          } else if (fl.tint === 2) {
            rv = Math.min(255, rv * 1.05);
            gv *= 0.88;
            bv *= 0.92;
          }
          const stAmt = p.isStripe * (0.35 + 0.65 * openAmt);
          rv = rv * (1 - stAmt) + lerpStops(lum, [0, 0.25, 0.55, 0.82, 1.1], S_R) * 255 * stAmt;
          gv = gv * (1 - stAmt) + lerpStops(lum, [0, 0.25, 0.55, 0.82, 1.1], S_G) * 255 * stAmt;
          bv = bv * (1 - stAmt) + lerpStops(lum, [0, 0.25, 0.55, 0.82, 1.1], S_B) * 255 * stAmt;

          plot(Math.floor(cx + sx * scalePx), Math.floor(cy - su * scalePx * 0.58), sd, lum, rv, gv, bv);
        }
      }

      // 3. Golden stamens & pistils glowing inside each lily
      for (let i = 0; i < scene.stamens.length; i++) {
        const stm = scene.stamens[i];
        const fl = stm.fl;
        const bloom = sst5((t - 2.9 - fl.bloomDelay) / 3.2);
        if (bloom <= 0.05) continue;

        for (let k = 0; k < stm.archPts.length; k++) {
          const ap = stm.archPts[k];
          const r = stm.isPistil ? 0.02 * fl.scale : (0.04 + 0.42 * bloom * ap.t) * fl.scale;
          const z = (0.18 + (stm.isPistil ? 0.72 : 0.64) * ap.t) * fl.scale;
          const lx = r * Math.cos(stm.ang);
          const ly = r * Math.sin(stm.ang);
          const [ox, oy, oz] = orientPoint(lx, ly, z, fl.tiltX, fl.yawZ);
          const [sx, su, sd] = project(fl.cx + ox, fl.cy + oy, fl.cz + oz);
          const lum = (ap.isTip ? 1.12 : 0.72) * bloom * globalFade;
          const rv = ap.isTip ? 255 : 230;
          const gv = ap.isTip ? 208 : 196;
          const bb = ap.isTip ? 72 : 112;
          plot(Math.floor(cx + sx * scalePx), Math.floor(cy - su * scalePx * 0.58), sd + 0.05, lum, rv, gv, bb);
        }
      }

      // 4. Gentle floating stardust / pollen
      const dustOn = 0.55 * sst((t - 0.3) / 1.0) * globalFade;
      for (let i = 0; i < scene.dust.length; i++) {
        const d = scene.dust[i];
        const y = ((d.y - d.v * t) % 1 + 1) % 1;
        const x = d.x + 0.018 * Math.sin(t * 0.8 + d.ph);
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.8 + d.ph * 2.2), 2);
        const lum = dustOn * d.s * (0.25 + 0.75 * tw);
        plot(Math.floor(x * COLS), Math.floor(y * ROWS), 0, lum, 246, 218, 255, 1);
      }

      // 5. Colorful ASCII Celebration Fireworks (launch rockets -> exploding bursts + falling sparks)
      for (let f = 0; f < scene.fireworks.length; f++) {
        const fw = scene.fireworks[f];
        const tau = t - fw.t0;
        const bx = fw.x * COLS;
        const by = fw.y * ROWS;

        // Rising rocket trail
        if (tau > -0.65 && tau < 0) {
          const p = sst((tau + 0.65) / 0.65);
          const ry = ROWS - 2 - (ROWS - 2 - by) * p;
          const [rr, gg, bb] = hsvToRgb(fw.hue, 0.35, 1);
          for (let tr = 0; tr < 6; tr++) {
            const fade = (1 - tr / 6) * 1.1 * globalFade;
            plot(Math.floor(bx), Math.floor(ry + tr), 1, fade, rr * 255, gg * 255, bb * 255, 1);
          }
        } else if (tau >= 0 && tau < 3.2) {
          const life = tau / 3.2;
          const fade = Math.pow(1 - life, 1.05) * globalFade;
          const coreFlash = Math.max(0, 1 - tau * 3.8) * globalFade;

          // Bright center flash
          if (coreFlash > 0.06) {
            const [cr, cg, cb] = hsvToRgb(fw.hue, 0.25, 1);
            for (let ox = -2; ox <= 2; ox++) {
              for (let oy = -1; oy <= 1; oy++) {
                plot(Math.floor(bx + ox), Math.floor(by + oy), 1, coreFlash * 1.2, cr * 255, cg * 255, cb * 255, 1);
              }
            }
          }

          // Exploding colorful multi-ring sparks with gravity & glowing trails
          for (let s = 0; s < fw.dirs.length; s++) {
            const d = fw.dirs[s];
            const [sr, sg, sb] = hsvToRgb(fw.hue + d.hueOff, 0.92, 1);
            const tw = 0.78 + 0.22 * Math.sin(t * 18 + d.tw);

            // Spark head + 4 fading trail points
            for (let tr = 0; tr < 5; tr++) {
              const tt = Math.max(0, tau - tr * 0.075);
              const px = bx + d.vx * tt * 15.0;
              const py = by + d.vy * tt * 8.6 + 2.3 * tt * tt;
              const trailFade = fade * (1.18 - tr * 0.21) * tw;
              plot(
                Math.floor(px),
                Math.floor(py),
                1,
                trailFade,
                sr * 255 + (tr === 0 ? 45 : 0),
                sg * 255 + (tr === 0 ? 45 : 0),
                sb * 255 + (tr === 0 ? 45 : 0),
                1
              );
            }
          }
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
          const l = lBuf[idx];
          if (l < 0.035) continue;

          const px = ox + (c + 0.5) * cellW;
          const rr = rBuf[idx];
          const gg = gBuf[idx];
          const bb = bBuf[idx];
          const kind = kindBuf[idx];

          if (kind === 1) {
            const ch = SPARK_CHARS[Math.min(SPARK_CHARS.length - 1, Math.floor(l * SPARK_CHARS.length))];
            ctx.shadowBlur = l > 0.35 ? 12 : 6;
            ctx.shadowColor = `rgba(${rr}, ${gg}, ${bb}, 0.9)`;
            ctx.fillStyle = `rgb(${rr}, ${gg}, ${bb})`;
            ctx.fillText(ch, px, py);
          } else {
            const ch = CHARS[Math.min(CHARS.length - 1, Math.floor(clamp(l * 1.12, 0, 1.12) * (CHARS.length - 1)))];
            ctx.shadowBlur = l > 0.48 ? 10 : 0;
            if (l > 0.48) {
              ctx.shadowColor = `rgba(${rr}, ${gg}, ${bb}, 0.72)`;
            }
            ctx.fillStyle = `rgb(${rr}, ${gg}, ${bb})`;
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
          className="fixed inset-0 z-[35] overflow-hidden bg-[#070612]"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          <p className="pointer-events-none fixed inset-x-0 top-5 text-center text-[11px] font-semibold uppercase tracking-[0.34em] text-[#E9D5FF]/80">
            Blooming Lilies &amp; Celebration Fireworks 🤍🎆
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
