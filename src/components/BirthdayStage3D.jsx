import React, { Suspense, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import CenterpieceCake from './CenterpieceCake';
import WallsetBackground from './WallsetBackground';
import { triggerBalloonGlitterSpill } from '../utils/popGlitter';

function GlitterBurst3D({ position, color, active }) {
  const groupRef = useRef();
  const particles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const theta = (i / 24) * Math.PI * 2;
        const speed = 1.1 + (i % 4) * 0.45;
        return {
          vx: Math.cos(theta) * speed,
          vy: (0.6 + (i % 3) * 0.55),
          vz: Math.sin(theta) * speed,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#FDE047' : color,
          size: 0.032 + (i % 3) * 0.014,
        };
      }),
    [color]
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
    const dt = state.clock.elapsedTime - startRef.current;

    groupRef.current.children.forEach((mesh, i) => {
      const p = particles[i];
      if (dt > 1.45) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      mesh.position.set(
        p.vx * dt,
        p.vy * dt - 1.8 * dt * dt,
        p.vz * dt
      );
      mesh.rotation.x = dt * 6;
      mesh.rotation.y = dt * 8;
      mesh.scale.setScalar(Math.max(0.01, 1 - dt / 1.45));
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef} position={position}>
      {particles.map((p, idx) => (
        <mesh key={idx}>
          <octahedronGeometry args={[p.size, 0]} />
          <meshBasicMaterial color={p.color} />
        </mesh>
      ))}
    </group>
  );
}

function Floating3DBalloon({ position, color, phase = 0, scale = 1 }) {
  const ref = useRef();
  const [popped, setPopped] = useState(false);
  const [burstPos, setBurstPos] = useState(position);

  useFrame((state) => {
    const t = state.clock.elapsedTime + phase;
    if (ref.current && !popped) {
      ref.current.position.y = position[1] + Math.sin(t * 1.15) * 0.24;
      ref.current.rotation.z = Math.sin(t * 0.8) * 0.08;
      ref.current.rotation.y = Math.cos(t * 0.6) * 0.15;
    }
  });

  const handlePop = (e) => {
    e.stopPropagation();
    if (popped) return;
    const currentY = ref.current ? ref.current.position.y : position[1];
    setBurstPos([position[0], currentY, position[2]]);
    setPopped(true);
    triggerBalloonGlitterSpill(e.clientX, e.clientY, color);

    setTimeout(() => {
      setPopped(false);
    }, 3400);
  };

  return (
    <>
      {!popped && (
        <group
          ref={ref}
          position={position}
          scale={scale}
          onClick={handlePop}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <mesh scale={[0.92, 1.15, 0.92]}>
            <sphereGeometry args={[0.36, 24, 24]} />
            <meshStandardMaterial color={color} roughness={0.18} metalness={0.08} />
          </mesh>
          <mesh position={[0, -0.43, 0]}>
            <coneGeometry args={[0.045, 0.07, 10]} />
            <meshStandardMaterial color={color} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.82, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.78, 6]} />
            <meshStandardMaterial color="#D8B15A" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
      )}
      <GlitterBurst3D position={burstPos} color={color} active={popped} />
    </>
  );
}

function ScrollCameraRig({ scrollProgress }) {
  const smoothedProgress = useRef(0);
  const lookAtTarget = useRef(new THREE.Vector3(0, 1.0, 0));

  useFrame((state) => {
    smoothedProgress.current = THREE.MathUtils.lerp(
      smoothedProgress.current,
      scrollProgress,
      0.065
    );
    const p = smoothedProgress.current;
    const t = state.clock.elapsedTime;

    const targetZ = THREE.MathUtils.lerp(7.9, 2.75, Math.min(1, p * 1.05));
    const targetY =
      p < 0.45
        ? THREE.MathUtils.lerp(2.75, 2.35, p / 0.45)
        : THREE.MathUtils.lerp(2.35, 3.35, (p - 0.45) / 0.55);
    const swayX = Math.sin(t * 0.45) * 0.08;

    state.camera.position.set(swayX, targetY, targetZ);

    const targetLookY = THREE.MathUtils.lerp(0.85, 0.45, p);
    lookAtTarget.current.set(0, targetLookY, 0);
    state.camera.lookAt(lookAtTarget.current);
  });

  return null;
}

export default function BirthdayStage3D({
  cakeStyleId,
  scrollProgress,
  step,
  candlesLit,
  smokeActive,
  nostrilCoords,
  onTapCandle,
}) {
  const foregroundBalloons = useMemo(
    () => [
      { position: [-2.75, 1.15, 2.2], color: '#C8A6F2', phase: 0.2, scale: 0.92 },
      { position: [2.8, 1.3, 2.0], color: '#E8C77B', phase: 1.4, scale: 0.96 },
      { position: [-2.35, 2.35, 0.8], color: '#F7E7DA', phase: 2.1, scale: 0.84 },
      { position: [2.45, 2.4, 0.6], color: '#A67CE2', phase: 0.9, scale: 0.86 },
    ],
    []
  );

  return (
    <div className="fixed inset-0 z-10">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true }}
        camera={{ position: [0, 2.25, 8.4], fov: 42 }}
      >
        <ambientLight intensity={0.95} color="#FAF3FF" />
        <hemisphereLight args={['#FFFDF9', '#D5B8F5', 0.85]} />
        <directionalLight position={[4, 7, 5]} intensity={1.25} color="#FFF8EE" castShadow />
        <directionalLight position={[-5, 4, 3]} intensity={0.6} color="#D8BFFF" />
        <pointLight position={[0, 3.2, 4.2]} intensity={0.55} color="#FFF1D6" />

        <ScrollCameraRig scrollProgress={scrollProgress} />

        <Suspense fallback={null}>
          <WallsetBackground />

          {foregroundBalloons.map((b, idx) => (
            <Floating3DBalloon key={idx} {...b} />
          ))}

          <CenterpieceCake
            cakeStyleId={cakeStyleId}
            step={step}
            candlesLit={candlesLit}
            smokeActive={smokeActive}
            nostrilCoords={nostrilCoords}
            onTapCandle={onTapCandle}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

