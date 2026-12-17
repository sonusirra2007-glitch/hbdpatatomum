import React from 'react';
import { Sparkles } from '@react-three/drei';

/**
 * Ambient 3D floating light dust & bokeh in front of the parallax scrapbook collage.
 */
export default function WallsetBackground() {
  return (
    <group position={[0, 0.2, -1.5]}>
      <Sparkles
        count={55}
        scale={[10, 5.5, 5]}
        size={2.8}
        speed={0.28}
        opacity={0.55}
        position={[0, 1.4, 1.5]}
        color="#F4DF9E"
      />
      <Sparkles
        count={40}
        scale={[9, 5, 4]}
        size={3.2}
        speed={0.22}
        opacity={0.45}
        position={[0, 1.2, 2.0]}
        color="#FCE4F2"
      />
    </group>
  );
}
