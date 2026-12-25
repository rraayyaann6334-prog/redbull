import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';

interface StudioLightingProps {
  targetPrimaryColor: React.MutableRefObject<THREE.Color>;
  targetSecondaryColor: React.MutableRefObject<THREE.Color>;
  haloZ?: number;
  haloScale?: number;
}

// Smooth exponential Gaussian radial glow fading to exact 0 well before plane edges
function useRadialTexture() {
  return useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(size, size);
      const data = img.data;
      const half = size * 0.5;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const nx = (x + 0.5 - half) / half;
          const ny = (y + 0.5 - half) / half;
          const r2 = nx * nx + ny * ny;
          const alpha = r2 >= 0.92 ? 0 : Math.exp(-5.8 * r2) * (1 - r2 / 0.92);
          const idx = (y * size + x) * 4;
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
          data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);
}

export const StudioLighting: React.FC<StudioLightingProps> = ({
  targetPrimaryColor,
  targetSecondaryColor,
  haloZ = -6.5,
  haloScale = 1,
}) => {
  const rimLightLeftRef = useRef<THREE.PointLight>(null);
  const rimLightRightRef = useRef<THREE.PointLight>(null);
  const haloPrimaryRef = useRef<THREE.MeshBasicMaterial>(null);
  const haloSecondaryRef = useRef<THREE.MeshBasicMaterial>(null);

  const radialTex = useRadialTexture();
  const currentPrimary = useMemo(() => new THREE.Color('#064DFF'), []);
  const currentSecondary = useMemo(() => new THREE.Color('#E31837'), []);

  useFrame((_, delta) => {
    const lerpSpeed = Math.min(1, delta * 4.0);
    currentPrimary.lerp(targetPrimaryColor.current, lerpSpeed);
    currentSecondary.lerp(targetSecondaryColor.current, lerpSpeed);

    if (rimLightLeftRef.current) rimLightLeftRef.current.color.copy(currentPrimary);
    if (rimLightRightRef.current) rimLightRightRef.current.color.copy(currentSecondary);
    if (haloPrimaryRef.current) haloPrimaryRef.current.color.copy(currentPrimary);
    if (haloSecondaryRef.current) haloSecondaryRef.current.color.copy(currentSecondary);
  });

  return (
    <>
      <ambientLight intensity={0.92} color="#f8faff" />

      {/* Balanced 360-degree studio key/fill (+Z front, -Z rear, left & right sides) so ALL angles keep bright vivid colors */}
      <directionalLight position={[0.6, 1.8, 6.2]} intensity={1.15} color="#ffffff" />
      <directionalLight position={[-0.6, 1.8, -6.2]} intensity={1.1} color="#f8faff" />
      <directionalLight position={[-5.2, 0.9, 0.0]} intensity={0.62} color="#f5f8ff" />
      <directionalLight position={[5.2, 0.9, 0.0]} intensity={0.62} color="#f5f8ff" />

      {/* Clean Overhead Silver Aluminum Lid Key Light (neutral white, zero blue lid cast) */}
      <spotLight position={[0, 5.2, 1.6]} angle={0.62} penumbra={0.92} intensity={18} color="#ffffff" castShadow />
      <spotLight position={[0, 4.8, -2.4]} angle={0.65} penumbra={0.92} intensity={14} color="#f8fafc" />

      {/* Subtle Distant Chromatic Rim Accents */}
      <pointLight ref={rimLightLeftRef} position={[-4.8, 0.3, -1.2]} intensity={3.8} distance={14} color="#064DFF" />
      <pointLight ref={rimLightRightRef} position={[4.8, -0.2, -1.2]} intensity={3.4} distance={14} color="#E31837" />

      {/* Precision Vertical Softboxes for Luminous Cylindrical Metallic Luster */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#141822']} />
        <Lightformer
          form="rect"
          intensity={1.35}
          position={[-4.8, 0.6, 2.6]}
          rotation={[0, Math.PI / 2.6, 0]}
          scale={[0.5, 7.2, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={1.25}
          position={[4.8, 0.5, 2.2]}
          rotation={[0, -Math.PI / 2.6, 0]}
          scale={[0.48, 7.0, 1]}
          color="#f8faff"
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          position={[-4.6, 0.5, -2.6]}
          rotation={[0, -Math.PI / 2.6, 0]}
          scale={[0.48, 7.0, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          position={[4.6, 0.5, -2.6]}
          rotation={[0, Math.PI / 2.6, 0]}
          scale={[0.48, 7.0, 1]}
          color="#f8faff"
        />
        <Lightformer
          form="ring"
          intensity={1.15}
          position={[0, 5.4, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[3.4, 3.4, 1]}
          color="#f4f8ff"
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          position={[0, -4.0, 1.5]}
          rotation={[-Math.PI / 2.4, 0, 0]}
          scale={[4.5, 2, 1]}
          color="#e2e8f0"
        />
      </Environment>

      {/* Subtle Smooth Exponential Atmospheric Backdrop Halo (zero sharp orb ring border) */}
      <group position={[0.15, 0, haloZ]} scale={haloScale} renderOrder={-20}>
        <mesh renderOrder={-20}>
          <planeGeometry args={[12.5, 12.5]} />
          <meshBasicMaterial
            ref={haloPrimaryRef}
            map={radialTex}
            color="#064DFF"
            transparent
            opacity={0.16}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[-0.7, -0.35, 0.15]} renderOrder={-19}>
          <planeGeometry args={[9.5, 9.5]} />
          <meshBasicMaterial
            ref={haloSecondaryRef}
            map={radialTex}
            color="#E31837"
            transparent
            opacity={0.11}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </>
  );
};
