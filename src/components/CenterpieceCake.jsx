import React, { Suspense, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Sparkles, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { CAKE_STYLE_MAP } from '../data/cakeStyles';
import { buildAllCakeTextures } from '../utils/cakeTextures';

useGLTF.preload('./assets/cakes/butterfly_cake.glb');

// ============================================================================
// NOSTRIL CANDLE COORDINATES ON /assets/cakes/friend-photo-4.png
// Normalized UV offsets relative to the center of the circular cake-top photo:
//   x: -0.5 (left edge) .. 0.0 (center) .. +0.5 (right edge)
//   y: -0.5 (bottom/chin edge) .. 0.0 (center) .. +0.5 (top/forehead edge)
// Fine-tune these (x, y) values so both candles sit right inside her nostrils!
// ============================================================================
export const PHOTO_DIAMETER = 2.66;
export const LEFT_NOSTRIL_COORDS = { x: 0.153, y: 0.119 };
export const RIGHT_NOSTRIL_COORDS = { x: 0.299, y: 0.127 };

const CAKE_TOP_Y = 1.12;
const CAKE_RADIUS = 1.56;

function createNumberBadgeTexture(text, bgColor, textColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(24, 34, 208, 180, 44);
  ctx.fill();

  ctx.strokeStyle = '#F7FBFF';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = 'bold 122px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Coquette Satin Ribbon Bow styled to the selected cake's palette
 */
function SatinRibbonBow({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  color = '#2F568B',
  knotColor = '#1F3E6A',
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh position={[-0.12, 0.03, 0]} rotation={[0.25, 0.2, 0.44]} scale={[1.28, 0.72, 0.56]}>
        <torusGeometry args={[0.085, 0.032, 10, 24]} />
        <meshStandardMaterial color={color} roughness={0.22} metalness={0.22} />
      </mesh>
      <mesh position={[0.12, 0.03, 0]} rotation={[0.25, -0.2, -0.44]} scale={[1.28, 0.72, 0.56]}>
        <torusGeometry args={[0.085, 0.032, 10, 24]} />
        <meshStandardMaterial color={color} roughness={0.22} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.02, 0.016]}>
        <sphereGeometry args={[0.044, 12, 12]} />
        <meshStandardMaterial color={knotColor} roughness={0.2} metalness={0.24} />
      </mesh>
      <mesh position={[-0.075, -0.12, 0.012]} rotation={[0.12, 0, 0.28]}>
        <boxGeometry args={[0.044, 0.24, 0.014]} />
        <meshStandardMaterial color={color} roughness={0.24} metalness={0.2} />
      </mesh>
      <mesh position={[0.075, -0.12, 0.012]} rotation={[0.12, 0, -0.28]}>
        <boxGeometry args={[0.044, 0.24, 0.014]} />
        <meshStandardMaterial color={color} roughness={0.24} metalness={0.2} />
      </mesh>
    </group>
  );
}

/**
 * Extra bespoke 3D surface & rim embellishments per chosen cake style
 * while preserving the unified round cake shape and size.
 */
function CakeStyleEmbellishments({ cakeStyleId }) {
  const ringAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2),
    []
  );

  if (cakeStyleId === 'velvetRose') {
    return (
      <group>
        {ringAngles.map((a, idx) => (
          <group
            key={idx}
            position={[Math.cos(a) * (CAKE_RADIUS + 0.01), 0.45 + (idx % 2) * 0.08, Math.sin(a) * (CAKE_RADIUS + 0.01)]}
            rotation={[0, -a + Math.PI / 2, 0]}
          >
            <mesh scale={[1, 1, 0.42]}>
              <torusGeometry args={[0.24, 0.08, 10, 20]} />
              <meshStandardMaterial color="#F7C2D3" roughness={0.36} />
            </mesh>
            <mesh position={[0, 0, 0.04]} scale={[1, 1, 0.55]}>
              <torusGeometry args={[0.13, 0.06, 10, 18]} />
              <meshStandardMaterial color="#D66286" roughness={0.34} />
            </mesh>
            <mesh position={[0, 0, 0.07]}>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshStandardMaterial color="#B54065" roughness={0.32} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (cakeStyleId === 'darkCastle') {
    return (
      <group>
        {/* Billowing silver-grey cloud puffs around lower rim */}
        {ringAngles.map((a, idx) => (
          <mesh
            key={`cloud-${idx}`}
            position={[Math.cos(a) * (CAKE_RADIUS + 0.04), 0.14 + (idx % 3) * 0.04, Math.sin(a) * (CAKE_RADIUS + 0.04)]}
          >
            <sphereGeometry args={[0.19 + (idx % 2) * 0.05, 12, 12]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#737B8B' : '#4E5564'} roughness={0.85} />
          </mesh>
        ))}
        {/* Delicate gothic castle spires along back rim */}
        {[-0.9, -0.45, 0.45, 0.9].map((xOffset, idx) => (
          <group key={`spire-${idx}`} position={[xOffset, CAKE_TOP_Y + 0.18, -1.18]}>
            <mesh>
              <cylinderGeometry args={[0.055, 0.07, 0.36, 10]} />
              <meshStandardMaterial color="#1E2028" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <coneGeometry args={[0.075, 0.24, 10]} />
              <meshStandardMaterial color="#121318" roughness={0.45} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (cakeStyleId === 'ivoryPalace') {
    return (
      <group>
        {ringAngles.map((a, idx) => (
          <mesh
            key={`floral-${idx}`}
            position={[Math.cos(a) * (CAKE_RADIUS - 0.04), CAKE_TOP_Y + 0.03, Math.sin(a) * (CAKE_RADIUS - 0.04)]}
          >
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#F4C5D3' : '#FFF8F0'} roughness={0.38} />
          </mesh>
        ))}
      </group>
    );
  }

  if (cakeStyleId === 'pinkLily') {
    return (
      <group>
        {ringAngles.map((a, idx) => (
          <mesh
            key={`piping-${idx}`}
            position={[Math.cos(a) * (CAKE_RADIUS - 0.03), CAKE_TOP_Y + 0.02, Math.sin(a) * (CAKE_RADIUS - 0.03)]}
          >
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color={idx % 3 === 0 ? '#F29BB9' : '#FFF9F6'} roughness={0.35} />
          </mesh>
        ))}
      </group>
    );
  }

  if (cakeStyleId === 'purpleButterfly') {
    return (
      <group>
        {ringAngles.map((a, idx) => (
          <mesh
            key={`goldfleck-${idx}`}
            position={[Math.cos(a) * (CAKE_RADIUS + 0.01), 0.3 + (idx % 3) * 0.24, Math.sin(a) * (CAKE_RADIUS + 0.01)]}
            rotation={[0, -a, 0.3]}
          >
            <boxGeometry args={[0.06, 0.06, 0.015]} />
            <meshStandardMaterial color="#E2BD6B" metalness={0.7} roughness={0.22} />
          </mesh>
        ))}
      </group>
    );
  }

  return null;
}

function NostrilCandle({ position, lit, stripeColor, onTapCandle }) {
  const flameRef = useRef();
  const glowRef = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (flameRef.current && lit) {
      flameRef.current.scale.x = 1 + Math.sin(t * 15) * 0.14;
      flameRef.current.scale.y = 1 + Math.sin(t * 19) * 0.2;
      flameRef.current.rotation.z = Math.sin(t * 10) * 0.1;
    }
    if (glowRef.current && lit) {
      glowRef.current.intensity = 0.85 + Math.sin(t * 14) * 0.18;
    }
  });

  return (
    <group
      position={position}
      rotation={[0.08, 0, 0]}
      onClick={(e) => {
        if (lit) {
          e.stopPropagation();
          onTapCandle();
        }
      }}
      onPointerOver={() => {
        if (lit) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.025, 0.30, 14]} />
        <meshStandardMaterial color="#F7FBFF" roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.045, 14]} />
        <meshStandardMaterial color="#D8B15A" metalness={0.48} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.21, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.045, 14]} />
        <meshStandardMaterial color={stripeColor} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.045, 8]} />
        <meshStandardMaterial color="#182C4A" />
      </mesh>

      {lit && (
        <group position={[0, 0.38, 0]}>
          <mesh ref={flameRef}>
            <coneGeometry args={[0.036, 0.115, 12]} />
            <meshBasicMaterial color="#FB923C" transparent opacity={0.95} />
          </mesh>
          <mesh position={[0, -0.012, 0]}>
            <sphereGeometry args={[0.02, 10, 10]} />
            <meshBasicMaterial color="#FEF9C3" />
          </mesh>
          <pointLight ref={glowRef} color="#FFBE55" intensity={0.85} distance={2.8} decay={2} />
        </group>
      )}
    </group>
  );
}

function NostrilSmokeWisps({ active, leftPos, rightPos }) {
  const groupRef = useRef();
  const puffs = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        base: i % 2 === 0 ? leftPos : rightPos,
        delay: Math.floor(i / 2) * 0.14,
        speed: 0.45 + (i % 3) * 0.12,
        drift: (i % 2 === 0 ? -1 : 1) * (0.05 + (i % 4) * 0.025),
      })),
    [leftPos, rightPos]
  );

  const startRef = useRef(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    if (!active) {
      startRef.current = null;
      return;
    }
    if (startRef.current === null) {
      startRef.current = state.clock.elapsedTime;
    }
    const elapsed = state.clock.elapsedTime - startRef.current;

    groupRef.current.children.forEach((mesh, idx) => {
      const p = puffs[idx];
      const life = Math.max(0, elapsed - p.delay);
      const progress = Math.min(1, life / 2.7);
      if (life <= 0 || progress >= 1) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      mesh.position.set(
        p.base[0] + Math.sin(elapsed * 2.8 + idx) * p.drift * (1 + progress),
        p.base[1] + 0.36 + life * p.speed,
        p.base[2] + Math.cos(elapsed * 2.2 + idx) * 0.05
      );
      mesh.scale.setScalar(0.03 + progress * 0.13);
      mesh.material.opacity = (1 - progress) * 0.45;
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef}>
      {puffs.map((_, idx) => (
        <mesh key={idx} visible={false}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial color="#E6EFF8" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

const HERO_BUTTERFLY_SKIP_INDICES = {
  ButterflyBodies: 3312, // First 1104 triangles belong to the big front centerpiece butterfly
  ButterflyForewings: 3072, // First 1024 triangles belong to the big centerpiece forewings
  ButterflyHindwings: 3072, // First 1024 triangles belong to the big centerpiece hindwings
};

function ButterflyDripGLBCake() {
  const { scene } = useGLTF('./assets/cakes/butterfly_cake.glb');
  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const skip = HERO_BUTTERFLY_SKIP_INDICES[child.name];
        if (skip && child.geometry?.index) {
          const geo = child.geometry.clone();
          geo.setDrawRange(skip, geo.index.count - skip);
          child.geometry = geo;
        }
      }
    });
    return clone;
  }, [scene]);

  // butterfly_cake.glb has CakeTierOmbre y = 0.10..1.28, rBase = 1.12.
  // Scaling by 1.32 & shifting y = -0.58 aligns its cake top to CAKE_TOP_Y (~1.11) & radius (~1.48).
  return <primitive object={clonedScene} scale={1.32} position={[0, -0.58, 0]} />;
}

export default function CenterpieceCake({
  cakeStyleId = 'oceanWhale',
  position = [0, -0.45, 0],
  step,
  candlesLit,
  smokeActive,
  nostrilCoords = { left: LEFT_NOSTRIL_COORDS, right: RIGHT_NOSTRIL_COORDS },
  onTapCandle,
}) {
  const isCustomGLB = cakeStyleId === 'butterflyDrip3D';
  const photoDiameter = isCustomGLB ? 2.24 : PHOTO_DIAMETER;
  const photoCenterOffset = isCustomGLB ? [0.06, CAKE_TOP_Y + 0.018, 0.02] : [0, CAKE_TOP_Y + 0.016, 0];
  const friendPhotoTex = useLoader(THREE.TextureLoader, './assets/cakes/friend-photo-4.png');
  friendPhotoTex.colorSpace = THREE.SRGBColorSpace;

  const allTextures = useMemo(() => buildAllCakeTextures(), []);
  const style = CAKE_STYLE_MAP[cakeStyleId] || CAKE_STYLE_MAP.oceanWhale;
  const activeTextures = allTextures[cakeStyleId] || allTextures.oceanWhale;

  const topper18Tex = useMemo(() => createNumberBadgeTexture('18', '#D8B15A', '#FFFDF7'), []);
  const topper17Tex = useMemo(
    () => createNumberBadgeTexture('17', style.topper17Bg, '#F5FAFF'),
    [style.topper17Bg]
  );

  const cakeGroupRef = useRef();
  const topper18Ref = useRef();
  const leg18Ref = useRef();
  const topper17Ref = useRef();
  const ediblePhotoRef = useRef();
  const kickStartRef = useRef(null);

  const sugarPearls = useMemo(() => {
    const pearls = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const y = 0.06 + ((i * 29) % 48) / 100;
      pearls.push({
        pos: [Math.cos(a) * (CAKE_RADIUS + 0.03), y, Math.sin(a) * (CAKE_RADIUS + 0.03)],
        size: i % 4 === 0 ? 0.036 : i % 2 === 0 ? 0.024 : 0.017,
      });
    }
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.18;
      const r = CAKE_RADIUS - 0.06 - (i % 3) * 0.08;
      pearls.push({
        pos: [Math.cos(a) * r, CAKE_TOP_Y + 0.015, Math.sin(a) * r],
        size: i % 3 === 0 ? 0.032 : 0.018,
      });
    }
    return pearls;
  }, []);

  const ribbonBows = useMemo(
    () => [
      { pos: [0, CAKE_TOP_Y - 0.16, CAKE_RADIUS + 0.018], rot: [0, 0, 0], scale: 1.25, color: style.bowColors[0] },
      { pos: [CAKE_RADIUS * 0.82, CAKE_TOP_Y - 0.16, CAKE_RADIUS * 0.59], rot: [0, 0.95, 0], scale: 1.15, color: style.bowColors[1] },
      { pos: [-CAKE_RADIUS * 0.82, CAKE_TOP_Y - 0.16, CAKE_RADIUS * 0.59], rot: [0, -0.95, 0], scale: 1.15, color: style.bowColors[1] },
      { pos: [CAKE_RADIUS * 0.72, CAKE_TOP_Y - 0.16, -CAKE_RADIUS * 0.71], rot: [0, 2.35, 0], scale: 1.1, color: style.bowColors[0] },
      { pos: [-CAKE_RADIUS * 0.72, CAKE_TOP_Y - 0.16, -CAKE_RADIUS * 0.71], rot: [0, -2.35, 0], scale: 1.1, color: style.bowColors[0] },
      { pos: [0.68, 0.44, CAKE_RADIUS * 0.91], rot: [0, 0.42, 0], scale: 1.05, color: style.bowColors[2] },
      { pos: [-0.68, 0.44, CAKE_RADIUS * 0.91], rot: [0, -0.42, 0], scale: 1.05, color: style.bowColors[2] },
    ],
    [style.bowColors]
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    if (cakeGroupRef.current) {
      const targetSway = step === 'photo_reveal' || step === 'candles_blown' ? 0.03 : 0.12;
      cakeGroupRef.current.rotation.y = Math.sin(t * 0.35) * targetSway;
    }

    const kickTriggered = step === 'kicking_17' || step === 'photo_reveal' || step === 'candles_blown';
    const showPhoto = step === 'photo_reveal' || step === 'candles_blown';

    const xShift = isCustomGLB ? 0.28 : 0;
    const zBase = isCustomGLB ? -0.14 : -0.32;

    if (!kickTriggered) {
      kickStartRef.current = null;
      if (topper18Ref.current) {
        topper18Ref.current.position.set(-0.34 + xShift, CAKE_TOP_Y + 0.38, zBase);
        topper18Ref.current.rotation.set(0, 0, 0.04 * Math.sin(t * 2));
        topper18Ref.current.scale.setScalar(1);
      }
      if (leg18Ref.current) leg18Ref.current.rotation.z = 0;
      if (topper17Ref.current) {
        topper17Ref.current.position.set(0.36 + xShift, CAKE_TOP_Y + 0.35, zBase);
        topper17Ref.current.rotation.set(0, 0, 0);
        topper17Ref.current.visible = true;
      }
    } else {
      if (kickStartRef.current === null) kickStartRef.current = t;
      const elapsed = t - kickStartRef.current;

      if (topper18Ref.current && leg18Ref.current) {
        const kickPulse = elapsed < 0.45 ? Math.sin((elapsed / 0.45) * Math.PI) : 0;
        leg18Ref.current.rotation.z = kickPulse * 1.15;
        topper18Ref.current.rotation.z = -kickPulse * 0.22;

        const targetScale = showPhoto ? 0.001 : 1;
        topper18Ref.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);
      }

      if (topper17Ref.current) {
        const flyTime = Math.max(0, elapsed - 0.18);
        if (flyTime < 1.8) {
          topper17Ref.current.visible = true;
          topper17Ref.current.position.x = 0.36 + xShift + flyTime * 2.4;
          topper17Ref.current.position.y = CAKE_TOP_Y + 0.35 + flyTime * 1.4 - 2.3 * flyTime * flyTime;
          topper17Ref.current.position.z = zBase + flyTime * 0.4;
          topper17Ref.current.rotation.z = -flyTime * 5.2;
        } else {
          topper17Ref.current.visible = false;
        }
      }
    }

    if (ediblePhotoRef.current) {
      const targetScale = showPhoto ? 1 : 0.001;
      ediblePhotoRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, 1), 0.14);
    }
  });

  const leftCandlePos = [
    photoCenterOffset[0] + nostrilCoords.left.x * photoDiameter,
    CAKE_TOP_Y + 0.02,
    photoCenterOffset[2] - nostrilCoords.left.y * photoDiameter,
  ];
  const rightCandlePos = [
    photoCenterOffset[0] + nostrilCoords.right.x * photoDiameter,
    CAKE_TOP_Y + 0.02,
    photoCenterOffset[2] - nostrilCoords.right.y * photoDiameter,
  ];

  return (
    <group ref={cakeGroupRef} position={position}>
      {isCustomGLB ? (
        <Suspense fallback={null}>
          <ButterflyDripGLBCake />
        </Suspense>
      ) : (
        <>
          {/* Cake Board Base */}
          <mesh position={[0, -0.04, 0]} receiveShadow>
            <cylinderGeometry args={[1.92, 1.92, 0.08, 56]} />
            <meshStandardMaterial color={style.boardColor} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.91, 0.018, 10, 56]} />
            <meshStandardMaterial color={style.boardTrim} metalness={0.35} roughness={0.3} />
          </mesh>

          {/* Main Round Cake Cylinder with Selected Cake Style Side Texture */}
          <mesh position={[0, CAKE_TOP_Y / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[CAKE_RADIUS, CAKE_RADIUS, CAKE_TOP_Y, 64, 1, true]} />
            <meshStandardMaterial map={activeTextures.sideTex} roughness={0.52} />
          </mesh>

          {/* Selected Cake Style Top Surface (Step 1) */}
          <mesh position={[0, CAKE_TOP_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[CAKE_RADIUS, 64]} />
            <meshStandardMaterial map={activeTextures.topTex} roughness={0.48} />
          </mesh>

          {/* Soft Rounded Top Frosting Lip */}
          <mesh position={[0, CAKE_TOP_Y - 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[CAKE_RADIUS - 0.02, 0.032, 12, 64]} />
            <meshStandardMaterial color={style.rimColor} roughness={0.46} />
          </mesh>

          {/* Cake-Specific 3D Embellishments */}
          <CakeStyleEmbellishments cakeStyleId={cakeStyleId} />

          {/* Graceful Satin Ribbon Bows Matched to Cake Style */}
          {ribbonBows.map((bow, idx) => (
            <SatinRibbonBow
              key={`bow-${idx}`}
              position={bow.pos}
              rotation={bow.rot}
              scale={bow.scale}
              color={bow.color}
              knotColor={style.bowKnotColor}
            />
          ))}

          {/* Scattered Pearlescent Sugar Pearls */}
          {sugarPearls.map((p, idx) => (
            <mesh key={`pearl-${idx}`} position={p.pos}>
              <sphereGeometry args={[p.size, 10, 10]} />
              <meshStandardMaterial color={style.pearlColor} roughness={0.14} metalness={0.25} />
            </mesh>
          ))}
        </>
      )}

      {/* STEP 1: "18 Kicking 17" Topper Characters */}
      <group ref={topper18Ref} position={[-0.34, CAKE_TOP_Y + 0.38, -0.32]}>
        <mesh position={[0, -0.22, -0.02]}>
          <cylinderGeometry args={[0.015, 0.015, 0.42, 8]} />
          <meshStandardMaterial color="#E6C999" />
        </mesh>
        <mesh>
          <planeGeometry args={[0.62, 0.62]} />
          <meshBasicMaterial map={topper18Tex} transparent side={THREE.DoubleSide} />
        </mesh>
        <group ref={leg18Ref} position={[0.16, -0.16, 0.02]}>
          <mesh position={[0.14, -0.04, 0]} rotation={[0, 0, -0.3]}>
            <capsuleGeometry args={[0.032, 0.22, 6, 10]} />
            <meshStandardMaterial color={style.bowKnotColor} roughness={0.35} />
          </mesh>
        </group>
      </group>

      <group ref={topper17Ref} position={[0.36, CAKE_TOP_Y + 0.35, -0.32]}>
        <mesh position={[0, -0.22, -0.02]}>
          <cylinderGeometry args={[0.014, 0.014, 0.4, 8]} />
          <meshStandardMaterial color="#E6C999" />
        </mesh>
        <mesh>
          <planeGeometry args={[0.54, 0.54]} />
          <meshBasicMaterial map={topper17Tex} transparent side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* STEP 2: Real Friend Photo Printed FLAT on Top of the Chosen Cake */}
      <mesh
        ref={ediblePhotoRef}
        position={photoCenterOffset}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.001, 0.001, 1]}
      >
        <circleGeometry args={[photoDiameter / 2, 64]} />
        <meshBasicMaterial map={friendPhotoTex} />
      </mesh>

      {/* STEP 3: Two Lit Birthday Candles Sticking Up Out of Both Real Nostrils */}
      {(step === 'photo_reveal' || step === 'candles_blown') && (
        <>
          <NostrilCandle
            position={leftCandlePos}
            lit={candlesLit}
            stripeColor={style.candleStripeColor}
            onTapCandle={onTapCandle}
          />
          <NostrilCandle
            position={rightCandlePos}
            lit={candlesLit}
            stripeColor={style.candleStripeColor}
            onTapCandle={onTapCandle}
          />
          <NostrilSmokeWisps
            active={smokeActive}
            leftPos={leftCandlePos}
            rightPos={rightCandlePos}
          />
        </>
      )}

      {/* Subtle Celebration Sparkles */}
      {(step === 'kicking_17' || step === 'photo_reveal') && (
        <Sparkles
          count={26}
          scale={[3.1, 1.8, 3.1]}
          size={3.0}
          speed={0.55}
          position={[0, CAKE_TOP_Y + 0.75, 0]}
          color={style.sparkleColor}
        />
      )}
    </group>
  );
}
