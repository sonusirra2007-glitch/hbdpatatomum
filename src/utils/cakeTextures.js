import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, wrapS = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (wrapS) tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function drawFourPointStar(ctx, x, y, r, fill = '#FFFFFF', stroke = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.28;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 1. OCEAN WHALE SHARK (cake let.jpg)
// ---------------------------------------------------------------------------
function buildOceanWhaleTextures() {
  const { canvas: tc, ctx: tctx } = makeCanvas(1024, 1024);
  const bg = tctx.createRadialGradient(512, 512, 40, 512, 512, 512);
  bg.addColorStop(0, '#1C4476');
  bg.addColorStop(0.45, '#4A74A5');
  bg.addColorStop(0.82, '#86A5C6');
  bg.addColorStop(1, '#9EB8D4');
  tctx.fillStyle = bg;
  tctx.fillRect(0, 0, 1024, 1024);

  const drawWhaleShark = (cx, cy, rot, flip = 1) => {
    tctx.save();
    tctx.translate(cx, cy);
    tctx.rotate(rot);
    tctx.scale(flip, 1);
    tctx.shadowColor = 'rgba(10, 26, 52, 0.38)';
    tctx.shadowBlur = 14;
    tctx.shadowOffsetY = 6;

    const grad = tctx.createLinearGradient(-170, -40, 170, 50);
    grad.addColorStop(0, '#102B54');
    grad.addColorStop(0.5, '#29578E');
    grad.addColorStop(1, '#5884B5');
    tctx.fillStyle = grad;

    tctx.beginPath();
    tctx.moveTo(-175, -10);
    tctx.quadraticCurveTo(-155, -62, -60, -56);
    tctx.quadraticCurveTo(45, -50, 138, 12);
    tctx.quadraticCurveTo(185, -18, 210, -48);
    tctx.quadraticCurveTo(188, 12, 168, 26);
    tctx.quadraticCurveTo(192, 58, 206, 78);
    tctx.quadraticCurveTo(155, 58, 126, 36);
    tctx.quadraticCurveTo(25, 42, -75, 46);
    tctx.quadraticCurveTo(-162, 42, -175, -10);
    tctx.closePath();
    tctx.fill();

    tctx.beginPath();
    tctx.moveTo(-62, -48);
    tctx.quadraticCurveTo(-32, -118, 18, -102);
    tctx.quadraticCurveTo(-10, -58, -18, -46);
    tctx.closePath();
    tctx.fill();

    tctx.beginPath();
    tctx.moveTo(-55, 36);
    tctx.quadraticCurveTo(-28, 102, 14, 92);
    tctx.quadraticCurveTo(-12, 48, -16, 38);
    tctx.closePath();
    tctx.fill();

    tctx.shadowBlur = 0;
    tctx.strokeStyle = '#0D2446';
    tctx.lineWidth = 3;
    tctx.stroke();

    for (let i = 0; i < 85; i++) {
      const sx = -140 + ((i * 53) % 270);
      const sy = -36 + ((i * 37) % 72);
      if (Math.hypot(sx * 0.45, sy) < 62) {
        tctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.88)' : 'rgba(216,236,255,0.6)';
        tctx.beginPath();
        tctx.arc(sx, sy, i % 4 === 0 ? 2.6 : 1.5, 0, Math.PI * 2);
        tctx.fill();
      }
    }
    tctx.restore();
  };

  drawWhaleShark(585, 345, 0.42, -1);
  drawWhaleShark(440, 665, 0.42 + Math.PI, -1);

  const drawJelly = (jx, jy, rot, sc = 1) => {
    tctx.save();
    tctx.translate(jx, jy);
    tctx.rotate(rot);
    tctx.scale(sc, sc);
    for (let i = -3; i <= 3; i++) {
      tctx.strokeStyle = i % 2 === 0 ? 'rgba(232,243,255,0.75)' : 'rgba(130,175,222,0.72)';
      tctx.lineWidth = 3;
      tctx.beginPath();
      tctx.moveTo(i * 11, 16);
      tctx.bezierCurveTo(i * 14 - 12, 55, i * 16 + 14, 95, i * 18, 142);
      tctx.stroke();
    }
    const dome = tctx.createRadialGradient(-8, -14, 6, 0, 0, 48);
    dome.addColorStop(0, 'rgba(255,255,255,0.92)');
    dome.addColorStop(0.55, 'rgba(182,212,242,0.78)');
    dome.addColorStop(1, 'rgba(105,148,198,0.85)');
    tctx.fillStyle = dome;
    tctx.beginPath();
    tctx.arc(0, 14, 44, Math.PI, 0, false);
    tctx.quadraticCurveTo(24, 24, 0, 18);
    tctx.quadraticCurveTo(-24, 24, -44, 14);
    tctx.fill();
    tctx.restore();
  };
  drawJelly(760, 215, -0.75, 1.05);
  drawJelly(235, 680, 2.35, 0.92);

  // Starfish
  tctx.save();
  tctx.translate(310, 255);
  tctx.fillStyle = '#5CA4D6';
  tctx.strokeStyle = '#245282';
  tctx.lineWidth = 3;
  tctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 48 : 20;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) tctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else tctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  tctx.closePath();
  tctx.fill();
  tctx.stroke();
  tctx.restore();

  drawFourPointStar(tctx, 245, 355, 22, '#FFFFFF', '#2C4E7C');
  drawFourPointStar(tctx, 740, 585, 21, '#FFFFFF', '#2C4E7C');

  for (let i = 0; i < 90; i++) {
    tctx.fillStyle = 'rgba(255,255,255,0.85)';
    tctx.beginPath();
    tctx.arc(110 + ((i * 197) % 800), 110 + ((i * 293) % 800), i % 5 === 0 ? 3.5 : 1.8, 0, Math.PI * 2);
    tctx.fill();
  }

  // Side texture: ocean waves
  const { canvas: sc, ctx: sctx } = makeCanvas(2048, 512);
  const sgrad = sctx.createLinearGradient(0, 0, 0, 512);
  sgrad.addColorStop(0, '#96B0CE');
  sgrad.addColorStop(0.55, '#6C8CB3');
  sgrad.addColorStop(1, '#4A6D9A');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 2048, 512);

  for (let i = 0; i < 24; i++) {
    const startX = (i / 24) * 2048;
    const peakY = 235 + Math.sin(i * 1.4) * 55;
    const wGrad = sctx.createLinearGradient(startX, peakY, startX + 180, 512);
    wGrad.addColorStop(0, 'rgba(242, 248, 255, 0.92)');
    wGrad.addColorStop(0.35, 'rgba(202, 223, 245, 0.82)');
    wGrad.addColorStop(1, 'rgba(116, 150, 192, 0.72)');
    sctx.fillStyle = wGrad;
    sctx.beginPath();
    sctx.moveTo(startX - 90, 512);
    sctx.quadraticCurveTo(startX + 40, peakY - 40, startX + 165, peakY + 55);
    sctx.quadraticCurveTo(startX + 225, 365, startX + 260, 512);
    sctx.closePath();
    sctx.fill();
  }

  return { topTex: toTexture(tc), sideTex: toTexture(sc, true) };
}

// ---------------------------------------------------------------------------
// 2. PINK LILY BLOOM (cake.jpg)
// ---------------------------------------------------------------------------
function buildPinkLilyTextures() {
  const { canvas: tc, ctx: tctx } = makeCanvas(1024, 1024);
  tctx.fillStyle = '#FBF5F2';
  tctx.fillRect(0, 0, 1024, 1024);

  // Giant blooming blush-pink stargazer lily across the top
  tctx.save();
  tctx.translate(512, 512);
  for (let i = 0; i < 6; i++) {
    tctx.save();
    tctx.rotate((i * Math.PI) / 3 + 0.25);
    const pg = tctx.createLinearGradient(0, 0, 0, -420);
    pg.addColorStop(0, '#DCE8A6');
    pg.addColorStop(0.24, '#F5CAD8');
    pg.addColorStop(0.75, '#DA7B9B');
    pg.addColorStop(1, '#F6DCE6');
    tctx.fillStyle = pg;
    tctx.shadowColor = 'rgba(120, 42, 72, 0.22)';
    tctx.shadowBlur = 16;
    tctx.beginPath();
    tctx.moveTo(0, 0);
    tctx.bezierCurveTo(-115, -140, -105, -330, 0, -430);
    tctx.bezierCurveTo(105, -330, 115, -140, 0, 0);
    tctx.fill();

    // Magenta speckles & silver shimmer along petal rib
    tctx.shadowBlur = 0;
    tctx.strokeStyle = 'rgba(255,255,255,0.6)';
    tctx.lineWidth = 4;
    tctx.beginPath();
    tctx.moveTo(0, -10);
    tctx.lineTo(0, -370);
    tctx.stroke();
    for (let s = 0; s < 22; s++) {
      tctx.fillStyle = 'rgba(148, 35, 76, 0.55)';
      tctx.beginPath();
      tctx.arc(Math.sin(s * 2.3) * 32, -90 - s * 11, 2.5, 0, Math.PI * 2);
      tctx.fill();
    }
    tctx.restore();
  }

  // Lily stamens
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.5;
    tctx.strokeStyle = '#C9D691';
    tctx.lineWidth = 5;
    tctx.beginPath();
    tctx.moveTo(0, 0);
    tctx.lineTo(Math.cos(a) * 145, Math.sin(a) * 145);
    tctx.stroke();
    tctx.fillStyle = '#8F2445';
    tctx.beginPath();
    tctx.ellipse(Math.cos(a) * 152, Math.sin(a) * 152, 14, 7, a, 0, Math.PI * 2);
    tctx.fill();
  }
  tctx.restore();

  // Side texture: ivory Lambeth cream with delicate draped swags
  const { canvas: sc, ctx: sctx } = makeCanvas(2048, 512);
  const sgrad = sctx.createLinearGradient(0, 0, 0, 512);
  sgrad.addColorStop(0, '#FCF8F5');
  sgrad.addColorStop(1, '#EFE5DF');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 2048, 512);

  sctx.strokeStyle = '#E5D3CE';
  sctx.lineWidth = 8;
  for (let i = 0; i < 12; i++) {
    const x0 = (i / 12) * 2048;
    const x1 = ((i + 1) / 12) * 2048;
    sctx.beginPath();
    sctx.moveTo(x0, 145);
    sctx.quadraticCurveTo((x0 + x1) / 2, 320, x1, 145);
    sctx.stroke();
  }
  return { topTex: toTexture(tc), sideTex: toTexture(sc, true) };
}

// ---------------------------------------------------------------------------
// 3. VELVET ROSE PETALS (cake3.jpg)
// ---------------------------------------------------------------------------
function buildVelvetRoseTextures() {
  const { canvas: tc, ctx: tctx } = makeCanvas(1024, 1024);
  const bg = tctx.createRadialGradient(512, 512, 60, 512, 512, 512);
  bg.addColorStop(0, '#D46184');
  bg.addColorStop(0.7, '#E687A4');
  bg.addColorStop(1, '#F2ACC2');
  tctx.fillStyle = bg;
  tctx.fillRect(0, 0, 1024, 1024);

  // Shimmering sugar sparkle across velvet pink top
  for (let i = 0; i < 320; i++) {
    tctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(255,214,230,0.65)';
    tctx.beginPath();
    tctx.arc((i * 173) % 1024, (i * 271) % 1024, i % 5 === 0 ? 2.8 : 1.4, 0, Math.PI * 2);
    tctx.fill();
  }

  // Side texture: giant blush-pink & cream ombre garden roses
  const { canvas: sc, ctx: sctx } = makeCanvas(2048, 512);
  sctx.fillStyle = '#E17E9C';
  sctx.fillRect(0, 0, 2048, 512);

  for (let r = 0; r < 10; r++) {
    const cx = (r + 0.5) * (2048 / 10);
    const cy = 275 + (r % 2 === 0 ? -18 : 18);
    for (let ring = 4; ring >= 0; ring--) {
      const rad = 42 + ring * 34;
      const petals = 6 + ring;
      for (let p = 0; p < petals; p++) {
        const a = (p / petals) * Math.PI * 2 + ring * 0.4;
        const px = cx + Math.cos(a) * rad * 0.55;
        const py = cy + Math.sin(a) * rad * 0.55;
        const pg = sctx.createRadialGradient(px, py, 6, px, py, rad * 0.65);
        pg.addColorStop(0, ring >= 3 ? '#FFF7FA' : '#F4ACC3');
        pg.addColorStop(1, '#CE5C80');
        sctx.fillStyle = pg;
        sctx.beginPath();
        sctx.arc(px, py, rad * 0.48, 0, Math.PI * 2);
        sctx.fill();
      }
    }
  }
  return { topTex: toTexture(tc), sideTex: toTexture(sc, true) };
}

// ---------------------------------------------------------------------------
// 4. PURPLE BUTTERFLY (ckae 1.jpg)
// ---------------------------------------------------------------------------
function buildPurpleButterflyTextures() {
  const { canvas: tc, ctx: tctx } = makeCanvas(1024, 1024);
  tctx.fillStyle = '#F7F1FA';
  tctx.fillRect(0, 0, 1024, 1024);

  // Swirled watercolor lilac-ivory backdrop
  for (let i = 0; i < 14; i++) {
    tctx.fillStyle = i % 2 === 0 ? 'rgba(148, 110, 198, 0.25)' : 'rgba(218, 192, 245, 0.35)';
    tctx.beginPath();
    tctx.arc(512 + Math.cos(i) * 260, 512 + Math.sin(i) * 260, 180, 0, Math.PI * 2);
    tctx.fill();
  }

  // Shimmering translucent violet butterfly wings spread across the cake top
  tctx.save();
  tctx.translate(512, 512);
  for (const dir of [-1, 1]) {
    tctx.save();
    tctx.scale(dir, 1);

    // Upper wing
    const uw = tctx.createRadialGradient(110, -90, 20, 210, -140, 320);
    uw.addColorStop(0, '#F7ECFF');
    uw.addColorStop(0.55, '#AD84D6');
    uw.addColorStop(1, '#5F3692');
    tctx.fillStyle = uw;
    tctx.beginPath();
    tctx.moveTo(0, -10);
    tctx.bezierCurveTo(130, -290, 410, -310, 405, -60);
    tctx.bezierCurveTo(385, 65, 165, 55, 0, 15);
    tctx.fill();

    // Lower wing
    const lw = tctx.createRadialGradient(90, 90, 20, 170, 160, 250);
    lw.addColorStop(0, '#F4E8FF');
    lw.addColorStop(0.6, '#9B6EC9');
    lw.addColorStop(1, '#582F8A');
    tctx.fillStyle = lw;
    tctx.beginPath();
    tctx.moveTo(0, 12);
    tctx.bezierCurveTo(180, 40, 320, 220, 195, 340);
    tctx.bezierCurveTo(85, 380, 25, 220, 0, 30);
    tctx.fill();

    // Gold wing veins
    tctx.strokeStyle = 'rgba(232, 194, 108, 0.85)';
    tctx.lineWidth = 4;
    for (let v = 0; v < 5; v++) {
      tctx.beginPath();
      tctx.moveTo(0, 0);
      tctx.quadraticCurveTo(150, -120 + v * 65, 310 - v * 35, -180 + v * 115);
      tctx.stroke();
    }
    tctx.restore();
  }
  tctx.restore();

  // Side texture: ivory & swirled palette-knife violet buttercream + gold leaf
  const { canvas: sc, ctx: sctx } = makeCanvas(2048, 512);
  sctx.fillStyle = '#F7F2EE';
  sctx.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 28; i++) {
    const x = (i / 28) * 2048;
    const y = 120 + Math.sin(i * 1.1) * 140;
    sctx.fillStyle = i % 3 === 0 ? 'rgba(128, 92, 178, 0.62)' : i % 3 === 1 ? 'rgba(176, 146, 214, 0.52)' : 'rgba(255,255,255,0.75)';
    sctx.beginPath();
    sctx.ellipse(x, y + 120, 150, 75, -0.35, 0, Math.PI * 2);
    sctx.fill();
  }
  for (let g = 0; g < 60; g++) {
    sctx.fillStyle = '#D8B15A';
    sctx.fillRect((g * 199) % 2048, 50 + ((g * 83) % 410), 8, 6);
  }
  return { topTex: toTexture(tc), sideTex: toTexture(sc, true) };
}

// ---------------------------------------------------------------------------
// 5. DARK GOTHIC CASTLE (big cake 1.jpg)
// ---------------------------------------------------------------------------
function buildDarkCastleTextures() {
  const { canvas: tc, ctx: tctx } = makeCanvas(1024, 1024);
  const bg = tctx.createRadialGradient(512, 512, 40, 512, 512, 512);
  bg.addColorStop(0, '#9DA6B5');
  bg.addColorStop(0.55, '#474D5C');
  bg.addColorStop(1, '#1A1C24');
  tctx.fillStyle = bg;
  tctx.fillRect(0, 0, 1024, 1024);

  // Gothic silver filigree mandala & stars
  tctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  tctx.lineWidth = 4;
  tctx.beginPath();
  tctx.arc(512, 512, 340, 0, Math.PI * 2);
  tctx.stroke();
  drawFourPointStar(tctx, 320, 320, 22, '#E2E8F0');
  drawFourPointStar(tctx, 710, 690, 20, '#E2E8F0');

  // Side texture: silver-mist ombre with smoky clouds & gothic arch silhouettes
  const { canvas: sc, ctx: sctx } = makeCanvas(2048, 512);
  const sgrad = sctx.createLinearGradient(0, 0, 0, 512);
  sgrad.addColorStop(0, '#A5AEBC');
  sgrad.addColorStop(0.5, '#484E5C');
  sgrad.addColorStop(1, '#161820');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 2048, 512);

  for (let i = 0; i < 36; i++) {
    sctx.fillStyle = i % 2 === 0 ? 'rgba(195, 204, 218, 0.42)' : 'rgba(130, 140, 158, 0.48)';
    sctx.beginPath();
    sctx.arc((i / 36) * 2048, 405 + Math.sin(i * 1.9) * 45, 72, 0, Math.PI * 2);
    sctx.fill();
  }
  return { topTex: toTexture(tc), sideTex: toTexture(sc, true) };
}

// ---------------------------------------------------------------------------
// 6. IVORY PALACE (big cake.jpg)
// ---------------------------------------------------------------------------
function buildIvoryPalaceTextures() {
  const { canvas: tc, ctx: tctx } = makeCanvas(1024, 1024);
  const bg = tctx.createRadialGradient(512, 512, 40, 512, 512, 512);
  bg.addColorStop(0, '#FFFDF9');
  bg.addColorStop(0.65, '#F8EFE3');
  bg.addColorStop(1, '#EAD7C8');
  tctx.fillStyle = bg;
  tctx.fillRect(0, 0, 1024, 1024);

  tctx.strokeStyle = '#DFC178';
  tctx.lineWidth = 6;
  tctx.beginPath();
  tctx.arc(512, 512, 360, 0, Math.PI * 2);
  tctx.stroke();
  drawFourPointStar(tctx, 512, 220, 24, '#DFC178');
  drawFourPointStar(tctx, 512, 804, 24, '#DFC178');

  // Side texture: ivory palace with warm golden-lit arched windows
  const { canvas: sc, ctx: sctx } = makeCanvas(2048, 512);
  const sgrad = sctx.createLinearGradient(0, 0, 0, 512);
  sgrad.addColorStop(0, '#FFFBF5');
  sgrad.addColorStop(1, '#EDE0D2');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 2048, 512);

  for (let i = 0; i < 16; i++) {
    const wx = (i + 0.5) * (2048 / 16);
    const wg = sctx.createRadialGradient(wx, 250, 10, wx, 250, 85);
    wg.addColorStop(0, '#FFF6D1');
    wg.addColorStop(0.6, '#F5D387');
    wg.addColorStop(1, 'rgba(235, 205, 150, 0.2)');
    sctx.fillStyle = wg;
    sctx.beginPath();
    sctx.arc(wx, 210, 38, Math.PI, 0);
    sctx.lineTo(wx + 38, 345);
    sctx.lineTo(wx - 38, 345);
    sctx.closePath();
    sctx.fill();
    sctx.strokeStyle = '#DFC492';
    sctx.lineWidth = 5;
    sctx.stroke();
  }
  return { topTex: toTexture(tc), sideTex: toTexture(sc, true) };
}

export function buildAllCakeTextures() {
  return {
    oceanWhale: buildOceanWhaleTextures(),
    pinkLily: buildPinkLilyTextures(),
    velvetRose: buildVelvetRoseTextures(),
    purpleButterfly: buildPurpleButterflyTextures(),
    darkCastle: buildDarkCastleTextures(),
    ivoryPalace: buildIvoryPalaceTextures(),
  };
}
