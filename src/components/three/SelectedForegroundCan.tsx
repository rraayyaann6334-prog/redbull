import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RedBullProduct } from '../../types/redbull';

interface SelectedForegroundCanProps {
  product: RedBullProduct;
  modelOverride?: string;
  showPedestal?: boolean;
  /** External continuous Y/X target rotation (controlled by Scene 2 or Detail Modal) */
  rotationTargetRef: React.MutableRefObject<{
    yaw: number;
    pitch: number;
    baseYaw: number;
    basePitch: number;
    continuousSpin: boolean;
  }>;
  onModelLoaded?: (productId: string) => void;
  onClick?: () => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
}

const sharedGltfLoader = new GLTFLoader();
const sharedTexLoader = new THREE.TextureLoader();

const gltfCache = new Map<string, Promise<THREE.Group>>();
const texCache = new Map<string, Promise<THREE.Texture>>();

function loadGltfSceneCached(url: string): Promise<THREE.Group> {
  let cached = gltfCache.get(url);
  if (!cached) {
    cached = new Promise<THREE.Group>((resolve, reject) => {
      sharedGltfLoader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => {
          gltfCache.delete(url);
          reject(err);
        }
      );
    });
    gltfCache.set(url, cached);
  }
  return cached;
}

function loadTextureCached(
  url: string,
  isColor: boolean,
  maxAnisotropy: number
): Promise<THREE.Texture> {
  let cached = texCache.get(url);
  if (!cached) {
    cached = new Promise<THREE.Texture>((resolve, reject) => {
      sharedTexLoader.load(
        url,
        (tex) => {
          tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.anisotropy = Math.min(isColor ? 16 : 8, maxAnisotropy);
          tex.needsUpdate = true;
          resolve(tex);
        },
        undefined,
        (err) => {
          texCache.delete(url);
          reject(err);
        }
      );
    });
    texCache.set(url, cached);
  }
  return cached;
}

export function preloadForegroundCanAssets(product: RedBullProduct, maxAnisotropy = 8) {
  loadGltfSceneCached(product.modelUrl).catch(() => {});
  loadTextureCached(product.textureUrl, true, maxAnisotropy).catch(() => {});
  loadTextureCached('/textures/can-normal.png', false, maxAnisotropy).catch(() => {});
  loadTextureCached('/textures/can-roughness.png', false, maxAnisotropy).catch(() => {});
  loadTextureCached('/textures/can-metalness.png', false, maxAnisotropy).catch(() => {});
}

function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });
  }
}

export const SelectedForegroundCan: React.FC<SelectedForegroundCanProps> = ({
  product,
  modelOverride,
  showPedestal = true,
  rotationTargetRef,
  onModelLoaded,
  onClick,
  onPointerOver,
  onPointerOut,
}) => {
  const { gl } = useThree();
  const selectedProductGroupRef = useRef<THREE.Group>(null);
  const modelHolderRef = useRef<THREE.Group>(null);
  const loadSeqRef = useRef(0);

  const modelUrl = modelOverride || product.modelUrl;

  useEffect(() => {
    const holder = modelHolderRef.current;
    if (!holder) return;

    // 1–4. Identify old foreground model, invalidate async loads, remove & dispose immediately
    const token = ++loadSeqRef.current;
    disposeGroupChildren(holder);

    const maxAniso = gl.capabilities.getMaxAnisotropy();
    const isShot = modelUrl.includes('shot');

    // 5–7. Async load target GLTF + 4K label + aluminum PBR maps, validate active token, mount ONE can
    Promise.all([
      loadGltfSceneCached(modelUrl),
      loadTextureCached(product.textureUrl, true, maxAniso),
      loadTextureCached('/textures/can-normal.png', false, maxAniso),
      loadTextureCached('/textures/can-roughness.png', false, maxAniso),
      loadTextureCached('/textures/can-metalness.png', false, maxAniso),
    ])
      .then(([baseScene, colorMap, normalMap, roughnessMap, metalnessMap]) => {
        if (token !== loadSeqRef.current || !modelHolderRef.current) return;

        // Guarantee empty container right before mounting active product
        disposeGroupChildren(modelHolderRef.current);

        const clone = baseScene.clone(true);

        const labelMaterial = new THREE.MeshPhysicalMaterial({
          map: colorMap,
          normalMap: isShot ? null : normalMap,
          normalScale: new THREE.Vector2(0.032, 0.032),
          roughnessMap: isShot ? null : roughnessMap,
          metalnessMap: isShot ? null : metalnessMap,
          metalness: isShot ? 0.22 : 0.42,
          roughness: isShot ? 0.24 : 0.46,
          clearcoat: 0.28,
          clearcoatRoughness: 0.16,
          reflectivity: 0.9,
          envMapIntensity: 1.32,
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

        clone.traverse((obj) => {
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
              const orig = (mesh.material as THREE.MeshStandardMaterial).clone();
              orig.envMapIntensity = 0.85;
              orig.transparent = false;
              orig.opacity = 1;
              orig.depthWrite = true;
              orig.depthTest = true;
              orig.side = THREE.FrontSide;
              mesh.material = orig;
            } else if (mesh.name.includes('PullTab') || mesh.name === 'CanPullTab') {
              mesh.material = pullTabMaterial;
            } else {
              mesh.material = aluminumMaterial;
            }
          }
        });

        // Snap rotation state cleanly to active preset when a newly selected model mounts
        if (selectedProductGroupRef.current) {
          const rt = rotationTargetRef.current;
          selectedProductGroupRef.current.rotation.set(rt.basePitch + rt.pitch, rt.baseYaw + rt.yaw, 0);
        }

        modelHolderRef.current.add(clone);
        onModelLoaded?.(product.id);
      })
      .catch((err) => {
        if (token === loadSeqRef.current) {
          console.error(`Failed loading foreground model for ${product.id}:`, err);
        }
      });

    return () => {
      loadSeqRef.current += 1;
      disposeGroupChildren(holder);
    };
  }, [gl, product.id, product.textureUrl, product.pullTabColor, modelUrl, onModelLoaded]);

  useFrame((_, delta) => {
    const group = selectedProductGroupRef.current;
    if (!group) return;
    const dt = Math.min(delta, 0.05);
    const rt = rotationTargetRef.current;

    if (rt.continuousSpin) {
      rt.yaw += dt * 0.85;
    }

    const targetY = rt.baseYaw + rt.yaw;
    const targetX = rt.basePitch + rt.pitch;

    group.rotation.y = rt.continuousSpin
      ? THREE.MathUtils.lerp(group.rotation.y, targetY, Math.min(1, dt * 10))
      : group.rotation.y +
        Math.atan2(Math.sin(targetY - group.rotation.y), Math.cos(targetY - group.rotation.y)) *
          Math.min(1, dt * 8.5);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetX, Math.min(1, dt * 8.5));
  });

  const isShotModel = modelUrl.includes('shot');
  const pedY = modelUrl.includes('355') ? -0.84 : isShotModel ? -0.49 : -0.76;

  return (
    <group
      ref={selectedProductGroupRef}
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
      <group ref={modelHolderRef} position={[0, isShotModel ? -0.05 : 0, 0]} />
      {showPedestal && (
        <group position={[0, pedY, 0]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[0.36, 0.4, 0.04, 48]} />
            <meshStandardMaterial color="#0e1015" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.33, 0.355, 48]} />
            <meshBasicMaterial color={product.glowColor} opacity={0.9} transparent={false} />
          </mesh>
        </group>
      )}
    </group>
  );
};

