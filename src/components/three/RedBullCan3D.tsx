import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import { RedBullProduct } from '../../types/redbull';

interface RedBullCan3DProps {
  product: RedBullProduct;
  modelOverride?: string;
  showPedestal?: boolean;
  pedestalGlow?: string;
  onClick?: () => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
}

export const RedBullCan3D: React.FC<RedBullCan3DProps> = React.memo(
  ({
    product,
    modelOverride,
    showPedestal = false,
    pedestalGlow,
    onClick,
    onPointerOver,
    onPointerOut,
  }) => {
    const { gl } = useThree();
    const modelUrl = modelOverride || product.modelUrl;
    const gltf = useGLTF(modelUrl);

    // Load sharp product artwork + clean brushed-aluminum PBR maps (no artificial water spots)
    const [colorMap, normalMap, roughnessMap, metalnessMap] = useTexture([
      product.textureUrl,
      '/textures/can-normal.png',
      '/textures/can-roughness.png',
      '/textures/can-metalness.png',
    ]);

    useEffect(() => {
      const maxAniso = gl.capabilities.getMaxAnisotropy();

      colorMap.colorSpace = THREE.SRGBColorSpace;
      colorMap.generateMipmaps = true;
      colorMap.minFilter = THREE.LinearMipmapLinearFilter;
      colorMap.magFilter = THREE.LinearFilter;
      colorMap.wrapS = THREE.RepeatWrapping;
      colorMap.wrapT = THREE.ClampToEdgeWrapping;
      colorMap.anisotropy = Math.min(16, maxAniso);
      colorMap.needsUpdate = true;

      [normalMap, roughnessMap, metalnessMap].forEach((m) => {
        m.colorSpace = THREE.NoColorSpace;
        m.generateMipmaps = true;
        m.minFilter = THREE.LinearMipmapLinearFilter;
        m.magFilter = THREE.LinearFilter;
        m.wrapS = THREE.RepeatWrapping;
        m.wrapT = THREE.ClampToEdgeWrapping;
        m.anisotropy = Math.min(8, maxAniso);
        m.needsUpdate = true;
      });
    }, [gl, colorMap, normalMap, roughnessMap, metalnessMap]);

    // Clone GLTF scene cleanly and wire balanced brushed-aluminum PBR materials
    const clonedScene = useMemo(() => {
      const root = gltf.scene.clone(true);
      const isShot = modelUrl.includes('shot');

      const labelMaterial = new THREE.MeshPhysicalMaterial({
        map: colorMap,
        normalMap: isShot ? null : normalMap,
        normalScale: new THREE.Vector2(0.032, 0.032),
        roughnessMap: isShot ? null : roughnessMap,
        metalnessMap: isShot ? null : metalnessMap,
        metalness: isShot ? 0.22 : 0.36,
        roughness: isShot ? 0.24 : 0.42,
        clearcoat: 0.34,
        clearcoatRoughness: 0.14,
        reflectivity: 0.92,
        envMapIntensity: 1.48,
        transparent: false,
        opacity: 1,
        depthWrite: true,
        depthTest: true,
        side: THREE.FrontSide,
      });

      const aluminumMaterial = new THREE.MeshPhysicalMaterial({
        color: isShot ? new THREE.Color('#0c1b47') : new THREE.Color('#f1f5f9'),
        metalness: isShot ? 0.35 : 0.96,
        roughness: isShot ? 0.24 : 0.14,
        clearcoat: 0.22,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.45,
        transparent: false,
        opacity: 1,
        depthWrite: true,
        depthTest: true,
        side: THREE.FrontSide,
      });

      const openingWellMaterial = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#b6c0ce'),
        metalness: 0.9,
        roughness: 0.24,
        envMapIntensity: 1.2,
        transparent: false,
        opacity: 1,
        depthWrite: true,
        depthTest: true,
        side: THREE.FrontSide,
      });

      const pullTabMaterial = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(isShot ? product.pullTabColor : '#e8edf3'),
        metalness: isShot ? 0.38 : 0.94,
        roughness: isShot ? 0.22 : 0.16,
        clearcoat: 0.2,
        envMapIntensity: 1.35,
        transparent: false,
        opacity: 1,
        depthWrite: true,
        depthTest: true,
        side: THREE.FrontSide,
      });

      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.visible = true;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          if (mesh.name === 'CanBody') {
            mesh.material = labelMaterial;
          } else if (mesh.name === 'LidOpeningWell') {
            mesh.material = openingWellMaterial;
          } else if (isShot) {
            const origMat = (mesh.material as THREE.MeshStandardMaterial).clone();
            origMat.envMapIntensity = 0.85;
            origMat.transparent = false;
            origMat.opacity = 1;
            origMat.depthWrite = true;
            origMat.depthTest = true;
            origMat.side = THREE.FrontSide;
            mesh.material = origMat;
          } else if (mesh.name.includes('PullTab') || mesh.name === 'CanPullTab') {
            mesh.material = pullTabMaterial;
          } else {
            mesh.material = aluminumMaterial;
          }
        }
      });

      return root;
    }, [gltf.scene, colorMap, normalMap, roughnessMap, metalnessMap, modelUrl, product.pullTabColor]);

    // Dispose cloned materials cleanly on unmount/swap
    useEffect(() => {
      return () => {
        clonedScene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = (obj as THREE.Mesh).material;
            if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
            else if (m) m.dispose();
          }
        });
      };
    }, [clonedScene]);

    const glowHex = pedestalGlow || product.glowColor;

    return (
      <group
        onClick={(e) => {
          if (onClick) {
            e.stopPropagation();
            onClick();
          }
        }}
        onPointerOver={(e) => {
          if (onPointerOver) {
            e.stopPropagation();
            onPointerOver();
          }
        }}
        onPointerOut={(e) => {
          if (onPointerOut) {
            e.stopPropagation();
            onPointerOut();
          }
        }}
      >
        <primitive object={clonedScene} />

        {/* Subtle brushed obsidian pedestal ring when product is focused in studio */}
        {showPedestal && (
          <group position={[0, -0.84, 0]}>
            <mesh receiveShadow>
              <cylinderGeometry args={[0.38, 0.42, 0.045, 48]} />
              <meshStandardMaterial color="#0e1015" metalness={0.85} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.35, 0.375, 48]} />
              <meshBasicMaterial color={glowHex} transparent opacity={0.8} />
            </mesh>
            <mesh position={[0, -0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.56, 48]} />
              <meshBasicMaterial color={glowHex} transparent opacity={0.14} />
            </mesh>
          </group>
        )}
      </group>
    );
  }
);

// Preload GLB models & primary PBR maps immediately so cans never appear half-loaded
useGLTF.preload('/models/redbull-can-250.glb');
useGLTF.preload('/models/redbull-can-355.glb');
useTexture.preload('/textures/cans/original.png');
useTexture.preload('/textures/can-normal.png');
useTexture.preload('/textures/can-roughness.png');
useTexture.preload('/textures/can-metalness.png');
