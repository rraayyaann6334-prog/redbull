import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF, useTexture } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { PRODUCTS } from '../../data/products';
import { RedBullProduct } from '../../types/redbull';
import { RedBullCan3D } from './RedBullCan3D';
import { SelectedForegroundCan, preloadForegroundCanAssets } from './SelectedForegroundCan';

// Preload GLB geometries, PBR maps & all 12 4K label textures cleanly
useGLTF.preload('/models/redbull-can-250.glb');
useGLTF.preload('/models/redbull-can-355.glb');
useTexture.preload('/textures/can-normal.png');
useTexture.preload('/textures/can-roughness.png');
useTexture.preload('/textures/can-metalness.png');
PRODUCTS.forEach((p) => useTexture.preload(p.textureUrl));

export type StageViewPreset = 'FRONT' | 'SIDE' | 'BACK' | 'TOP' | 'SPIN' | 'RESET';

export interface EditionAtmospherePalette {
  primary: string;
  secondary: string;
  core: string;
  rim: string;
}

export const EDITION_ATMOSPHERE: Record<string, EditionAtmospherePalette> = {
  original: {
    primary: '#064DFF',
    secondary: '#E31837',
    core: '#3B82F6',
    rim: '#60A5FA',
  },
  sugarfree: {
    primary: '#06B6D4',
    secondary: '#E2E8F0',
    core: '#38BDF8',
    rim: '#67E8F9',
  },
  zero: {
    primary: '#3B82F6',
    secondary: '#CBD5E1',
    core: '#93C5FD',
    rim: '#BAE6FD',
  },
  'summer-juneberry': {
    primary: '#0284C7',
    secondary: '#14B8A6',
    core: '#0EA5E9',
    rim: '#2DD4BF',
  },
  'red-cranberry': {
    primary: '#E11D48',
    secondary: '#991B1B',
    core: '#FB7185',
    rim: '#FDA4AF',
  },
  'peach-white': {
    primary: '#EC4899',
    secondary: '#FB923C',
    core: '#F472B6',
    rim: '#FDBA74',
  },
  'yellow-tropical': {
    primary: '#EAB308',
    secondary: '#D97706',
    core: '#FACC15',
    rim: '#FDE047',
  },
  'amber-strawberry-apricot': {
    primary: '#EA580C',
    secondary: '#F59E0B',
    core: '#FB923C',
    rim: '#FDBA74',
  },
  'green-kiwi-apple': {
    primary: '#10B981',
    secondary: '#14B8A6',
    core: '#34D399',
    rim: '#5EEAD4',
  },
  'white-coconut': {
    primary: '#94A3B8',
    secondary: '#2563EB',
    core: '#E2E8F0',
    rim: '#DBEAFE',
  },
  'blue-blueberry': {
    primary: '#1D4ED8',
    secondary: '#064DFF',
    core: '#3B82F6',
    rim: '#60A5FA',
  },
  'organics-cola': {
    primary: '#B91C1C',
    secondary: '#D97706',
    core: '#EF4444',
    rim: '#FBBF24',
  },
};

export interface CircularCollectionStageProps {
  activeProduct: RedBullProduct;
  isInspecting: boolean;
  autoOrbit: boolean;
  targetOrbitIndex: number;
  orbitTargetSeq: number;
  stageViewPreset: StageViewPreset;
  stagePresetTrigger: { preset: StageViewPreset; seq: number };
  zoomDelta?: number;
  onSelectOrbitProduct: (product: RedBullProduct) => void;
  onInspectProduct: (product: RedBullProduct) => void;
  onFrontProductChange: (productId: string) => void;
  isVisible: boolean;
  reducedMotion: boolean;
}

const PRESET_YAW: Record<StageViewPreset, number> = {
  FRONT: 0,
  SIDE: Math.PI / 2,
  BACK: Math.PI,
  TOP: 0,
  SPIN: 0,
  RESET: 0,
};

const ORBIT_CENTER_Z = -0.3;
const ORBIT_FLOOR_Y = -0.78;
const PLATFORM_HEIGHT = 0.28;

function normalizeAngle(rad: number): number {
  return Math.atan2(Math.sin(rad), Math.cos(rad));
}

function createFloorGlowTexture(): THREE.CanvasTexture {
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
        const a = r2 >= 0.94 ? 0 : Math.exp(-4.4 * r2) * (1 - r2 / 0.94);
        const idx = (y * size + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createEllipticalTrackGeometry(radiusX: number, radiusZ: number, tubeRadius: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const segments = 96;
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.sin(a) * radiusX, 0, Math.cos(a) * radiusZ));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 128, tubeRadius, 8, true);
}

const OrbitAndInspectScene: React.FC<Omit<CircularCollectionStageProps, 'isVisible'>> = ({
  activeProduct,
  isInspecting,
  autoOrbit,
  targetOrbitIndex,
  orbitTargetSeq,
  stageViewPreset,
  stagePresetTrigger,
  zoomDelta = 0,
  onSelectOrbitProduct,
  onInspectProduct,
  onFrontProductChange,
  reducedMotion,
}) => {
  const { camera, pointer, size, gl, scene } = useThree();
  const isMobile = size.width < 640;
  const isTablet = size.width >= 640 && size.width < 1024;

  const radiusX = isMobile ? 1.62 : isTablet ? 2.45 : 2.95;
  const radiusZ = isMobile ? 1.58 : isTablet ? 1.90 : 2.08;

  // Preload all 13 high-res textures + 3 GLBs cleanly into shared GPU cache
  useEffect(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy();
    preloadForegroundCanAssets(activeProduct, maxAniso);
    const timer = window.setTimeout(() => {
      PRODUCTS.forEach((p) => preloadForegroundCanAssets(p, maxAniso));
    }, 120);
    return () => window.clearTimeout(timer);
  }, [gl, activeProduct]);

  const floorTex = useMemo(() => createFloorGlowTexture(), []);
  useEffect(() => () => floorTex.dispose(), [floorTex]);

  const trackGeo = useMemo(
    () => createEllipticalTrackGeometry(radiusX, radiusZ, 0.011),
    [radiusX, radiusZ]
  );
  const outerTrackGeo = useMemo(
    () => createEllipticalTrackGeometry(radiusX + 0.14, radiusZ + 0.10, 0.0045),
    [radiusX, radiusZ]
  );
  useEffect(() => {
    return () => {
      trackGeo.dispose();
      outerTrackGeo.dispose();
    };
  }, [trackGeo, outerTrackGeo]);

  // Ref arrays for all 12 cans cleanly separated around one circular orbit
  const orbitCanRefs = useRef<(THREE.Group | null)[]>([]);
  const canShadowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const hoveredCanIdxRef = useRef<number | null>(null);
  const centerCanIdxRef = useRef<number>(0);
  const hoverAmountsRef = useRef<number[]>(PRODUCTS.map(() => 0));
  const spotTargetObj = useMemo(() => new THREE.Object3D(), []);
  const rimLeftRef = useRef<THREE.PointLight>(null);
  const rimRightRef = useRef<THREE.PointLight>(null);
  const floorHaloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const trackMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    scene.add(spotTargetObj);
    spotTargetObj.position.set(0, -0.1, isInspecting ? 0 : ORBIT_CENTER_Z + radiusZ * 0.42);
    return () => {
      scene.remove(spotTargetObj);
    };
  }, [scene, spotTargetObj, isInspecting, radiusZ]);

  // Dark studio radial shader backdrop with edition-colored studio halo
  const backdropShaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms: {
          uPrimary: { value: new THREE.Color('#064DFF') },
          uSecondary: { value: new THREE.Color('#E31837') },
          uCore: { value: new THREE.Color('#3B82F6') },
          uFocal: { value: new THREE.Vector2(0.5, 0.48) },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy * 2.0, 0.9999, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          uniform vec3 uCore;
          uniform vec2 uFocal;
          varying vec2 vUv;

          void main() {
            // Pure black cinematic studio with THREE soft white overhead spotlight cones
            vec3 bg = vec3(0.002, 0.002, 0.004);
            float coneL = exp(-pow((vUv.x - 0.28) / max(0.06, (1.08 - vUv.y) * 0.22), 2.0)) * smoothstep(0.28, 1.0, vUv.y);
            float coneC = exp(-pow((vUv.x - 0.50) / max(0.07, (1.08 - vUv.y) * 0.26), 2.0)) * smoothstep(0.22, 1.0, vUv.y);
            float coneR = exp(-pow((vUv.x - 0.72) / max(0.06, (1.08 - vUv.y) * 0.22), 2.0)) * smoothstep(0.28, 1.0, vUv.y);

            vec3 whiteSpot = vec3(0.84, 0.89, 0.98);
            vec3 col = bg + whiteSpot * (coneL * 0.22 + coneC * 0.14 + coneR * 0.22);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  useEffect(() => () => backdropShaderMat.dispose(), [backdropShaderMat]);

  const palette = EDITION_ATMOSPHERE[activeProduct.id] || {
    primary: activeProduct.glowColor,
    secondary: activeProduct.secondaryGlow,
    core: activeProduct.glowColor,
    rim: activeProduct.glowColor,
  };

  const curPrimary = useMemo(() => new THREE.Color(palette.primary), []);
  const curSecondary = useMemo(() => new THREE.Color(palette.secondary), []);
  const curCore = useMemo(() => new THREE.Color(palette.core), []);
  const curRim = useMemo(() => new THREE.Color(palette.rim), []);

  const tgtPrimary = useMemo(() => new THREE.Color(palette.primary), []);
  const tgtSecondary = useMemo(() => new THREE.Color(palette.secondary), []);
  const tgtCore = useMemo(() => new THREE.Color(palette.core), []);
  const tgtRim = useMemo(() => new THREE.Color(palette.rim), []);

  useEffect(() => {
    const p = EDITION_ATMOSPHERE[activeProduct.id] || {
      primary: activeProduct.glowColor,
      secondary: activeProduct.secondaryGlow,
      core: activeProduct.glowColor,
      rim: activeProduct.glowColor,
    };
    tgtPrimary.set(p.primary);
    tgtSecondary.set(p.secondary);
    tgtCore.set(p.core);
    tgtRim.set(p.rim);
  }, [activeProduct, tgtPrimary, tgtSecondary, tgtCore, tgtRim]);

  // Circular Orbit state with frame-rate-independent exponential damping
  const stepAngle = (Math.PI * 2) / PRODUCTS.length;
  const orbitAngleRef = useRef(0);
  const orbitVelocityRef = useRef(0);
  const orbitTargetAngleRef = useRef<number | null>(null);
  const lastReportedFrontIdRef = useRef<string>(activeProduct.id);

  // Sync smooth glide target whenever edition pill / arrows select an edition
  useEffect(() => {
    if (orbitTargetSeq === 0) return;
    const desired = -targetOrbitIndex * stepAngle;
    const diff = normalizeAngle(desired - orbitAngleRef.current);
    orbitTargetAngleRef.current = orbitAngleRef.current + diff;
    orbitVelocityRef.current = 0;
  }, [targetOrbitIndex, orbitTargetSeq, stepAngle]);

  // Individual inspection rotation ref (passed only to SelectedForegroundCan when inspecting)
  const selectedRotRef = useRef({
    yaw: 0,
    pitch: 0,
    baseYaw: 0,
    basePitch: 0.02,
    continuousSpin: false,
  });

  useEffect(() => {
    selectedRotRef.current.yaw = 0;
    selectedRotRef.current.pitch = 0;
    selectedRotRef.current.baseYaw = PRESET_YAW[stageViewPreset];
    selectedRotRef.current.basePitch = stageViewPreset === 'TOP' ? 0.14 : 0.02;
    selectedRotRef.current.continuousSpin = isInspecting && stagePresetTrigger.preset === 'SPIN';
  }, [activeProduct.id, isInspecting, stageViewPreset, stagePresetTrigger]);

  // Unified pointer & touch drag handler (orbits 360° in Orbit mode; rotates single can 360° in Inspect mode)
  const dragState = useRef({
    active: false,
    movedDist: 0,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const el = gl.domElement;

    const onDown = (e: PointerEvent) => {
      dragState.current.active = true;
      dragState.current.movedDist = 0;
      dragState.current.lastX = e.clientX;
      dragState.current.lastY = e.clientY;
      if (!isInspecting) {
        orbitTargetAngleRef.current = null;
        orbitVelocityRef.current = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!dragState.current.active) return;
      const dx = e.clientX - dragState.current.lastX;
      const dy = e.clientY - dragState.current.lastY;
      dragState.current.movedDist += Math.hypot(dx, dy);
      dragState.current.lastX = e.clientX;
      dragState.current.lastY = e.clientY;

      if (isInspecting) {
        selectedRotRef.current.continuousSpin = false;
        selectedRotRef.current.yaw += THREE.MathUtils.clamp(dx, -60, 60) * 0.0085;
        selectedRotRef.current.pitch = THREE.MathUtils.clamp(
          selectedRotRef.current.pitch + THREE.MathUtils.clamp(dy, -50, 50) * 0.0045,
          -0.68,
          0.68
        );
      } else {
        const clampedDx = THREE.MathUtils.clamp(dx, -70, 70);
        const deltaTheta = clampedDx * 0.0042;
        orbitAngleRef.current += deltaTheta;
        orbitVelocityRef.current = THREE.MathUtils.clamp(deltaTheta * 28, -2.0, 2.0);
      }
    };

    const onUp = () => {
      dragState.current.active = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1) {
        e.preventDefault();
        const clamped = THREE.MathUtils.clamp(e.deltaX, -80, 80);
        if (isInspecting) {
          selectedRotRef.current.continuousSpin = false;
          selectedRotRef.current.yaw -= clamped * 0.0028;
        } else {
          orbitTargetAngleRef.current = null;
          const d = -clamped * 0.0018;
          orbitAngleRef.current += d;
          orbitVelocityRef.current = THREE.MathUtils.clamp(d * 18, -1.8, 1.8);
        }
      }
    };

    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
    };
  }, [gl.domElement, isInspecting]);

  const smoothMouse = useRef({ x: 0, y: 0 });
  const camTargetPos = useMemo(() => new THREE.Vector3(0, 1.05, 5.95), []);
  const camLookAt = useMemo(() => new THREE.Vector3(0, -0.04, ORBIT_CENTER_Z), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.04);

    // 1. Update Orbit rotation cleanly with frame-rate-independent damping
    if (!isInspecting) {
      if (dragState.current.active) {
        // Direct drag tracking handled in pointermove
      } else if (orbitTargetAngleRef.current !== null) {
        const diff = orbitTargetAngleRef.current - orbitAngleRef.current;
        if (Math.abs(diff) < 0.001) {
          orbitAngleRef.current = orbitTargetAngleRef.current;
          orbitTargetAngleRef.current = null;
        } else {
          const ease = 1 - Math.exp(-3.8 * dt);
          orbitAngleRef.current += diff * ease;
        }
      } else {
        if (Math.abs(orbitVelocityRef.current) > 0.001) {
          orbitAngleRef.current += orbitVelocityRef.current * dt;
          orbitVelocityRef.current *= Math.exp(-3.6 * dt);
        } else if (autoOrbit && !reducedMotion) {
          orbitAngleRef.current += dt * 0.11;
        }
      }

      // Find which can is currently in the centre/front focus position
      let closestIdx = 0;
      let bestCos = -2;
      for (let i = 0; i < PRODUCTS.length; i++) {
        const theta = orbitAngleRef.current + i * stepAngle;
        const cosT = Math.cos(theta);
        if (cosT > bestCos) {
          bestCos = cosT;
          closestIdx = i;
        }
      }
      centerCanIdxRef.current = closestIdx;

      for (let i = 0; i < PRODUCTS.length; i++) {
        const prod = PRODUCTS[i];
        const theta = orbitAngleRef.current + i * stepAngle;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const is355 = prod.modelUrl.includes('355');
        const isShot = prod.modelUrl.includes('shot');
        const baseScale = isShot ? 1.26 : is355 ? 0.94 : 1.04;

        // ONLY the current centre/front can responds to hover (~1.4x zoom + bulge forward)
        const isEligibleHover = i === closestIdx && hoveredCanIdxRef.current === i;
        const hEase = 1 - Math.exp(-10 * dt);
        const hAmt = THREE.MathUtils.lerp(hoverAmountsRef.current[i] || 0, isEligibleHover ? 1 : 0, hEase);
        hoverAmountsRef.current[i] = hAmt;

        // Dynamic per-can centre zoom + subtle hover depth exclusively for the centre can
        const normFront = Math.max(0, (cosT - 0.35) / 0.65);
        const frontFactor = normFront * normFront * (3 - 2 * normFront); // smoothstep easing
        const targetScale = baseScale * (0.72 + 0.29 * frontFactor) * (1 + 0.25 * hAmt);
        const zoomZOffset = frontFactor * 0.42 + hAmt * 0.16;
        const bobY = reducedMotion
          ? 0
          : Math.sin(state.clock.elapsedTime * 1.45 + i * 0.7) * 0.008;
        const liftY = (isShot ? -0.14 : 0) + 0.08 * frontFactor + 0.025 * hAmt + bobY;

        const posX = sinT * radiusX;
        const posZ = cosT * radiusZ + ORBIT_CENTER_Z + zoomZOffset;

        const grp = orbitCanRefs.current[i];
        if (grp) {
          grp.position.set(posX, liftY, posZ);
          grp.rotation.y = theta;
          const sEase = 1 - Math.exp(-9 * dt);
          const nextScale = THREE.MathUtils.lerp(grp.scale.x || targetScale, targetScale, sEase);
          grp.scale.setScalar(nextScale);
        }

        const sh = canShadowRefs.current[i];
        if (sh) {
          sh.position.set(posX, ORBIT_FLOOR_Y + 0.008, posZ);
          const shMat = sh.material as THREE.MeshBasicMaterial;
          if (shMat) shMat.opacity = 0.22 + 0.32 * hAmt;
        }
      }

      const frontProd = PRODUCTS[closestIdx];
      if (frontProd && frontProd.id !== lastReportedFrontIdRef.current) {
        lastReportedFrontIdRef.current = frontProd.id;
        onFrontProductChange(frontProd.id);
      }
    } else {
      lastReportedFrontIdRef.current = activeProduct.id;
    }

    // 2. Smoothly blend edition studio colors
    const colorSpeed = Math.min(1, dt * 4.5);
    curPrimary.lerp(tgtPrimary, colorSpeed);
    curSecondary.lerp(tgtSecondary, colorSpeed);
    curCore.lerp(tgtCore, colorSpeed);
    curRim.lerp(tgtRim, colorSpeed);

    backdropShaderMat.uniforms.uPrimary.value.copy(curPrimary);
    backdropShaderMat.uniforms.uSecondary.value.copy(curSecondary);
    backdropShaderMat.uniforms.uCore.value.copy(curCore);
    backdropShaderMat.uniforms.uFocal.value.set(0.5, isInspecting ? 0.5 : 0.46);

    if (rimLeftRef.current) rimLeftRef.current.color.copy(curRim);
    if (rimRightRef.current) rimRightRef.current.color.copy(curSecondary);
    if (floorHaloMatRef.current) floorHaloMatRef.current.color.copy(curCore);
    if (trackMatRef.current) trackMatRef.current.color.copy(curRim);

    // 3. Responsive Camera Framing with frame-rate-independent damping
    const mouseEase = 1 - Math.exp(-3.2 * dt);
    smoothMouse.current.x = THREE.MathUtils.lerp(smoothMouse.current.x, pointer.x, mouseEase);
    smoothMouse.current.y = THREE.MathUtils.lerp(smoothMouse.current.y, pointer.y, mouseEase);
    const mx = reducedMotion ? 0 : smoothMouse.current.x;
    const my = reducedMotion ? 0 : smoothMouse.current.y;

    if (isInspecting && stageViewPreset === 'TOP') {
      camTargetPos.set(0, THREE.MathUtils.clamp(2.45 + zoomDelta * 0.45, 1.8, 3.1), 0.72 + zoomDelta * 0.25);
      camLookAt.set(0, 0.04, 0);
    } else if (isInspecting) {
      const inspectZ = isMobile ? 3.7 : isTablet ? 3.4 : 3.2;
      camTargetPos.set(
        mx * 0.04,
        0.04 + my * 0.03,
        THREE.MathUtils.clamp(inspectZ + zoomDelta, 2.25, 4.75)
      );
      camLookAt.set(0, -0.02, 0);
    } else {
      // Pulled-back slightly elevated camera framing the ENTIRE platform + sidewall + LEDs on mobile/tablet/desktop
      const orbitCamY = isMobile ? 2.05 : isTablet ? 1.72 : 1.56;
      const orbitCamZ = isMobile ? 10.6 : isTablet ? 8.4 : 7.45;
      camTargetPos.set(mx * 0.12, orbitCamY + my * 0.06, orbitCamZ);
      camLookAt.set(0, -0.22, ORBIT_CENTER_Z);
    }

    const camEase = 1 - Math.exp(-3.6 * dt);
    camera.position.lerp(camTargetPos, camEase);
    camera.lookAt(camLookAt);
  });

  const inspectIs355 = activeProduct.modelUrl.includes('355');
  const inspectIsShot = activeProduct.modelUrl.includes('shot');
  const inspectScale = inspectIsShot ? 1.45 : inspectIs355 ? 1.08 : 1.18;

  return (
    <>
      {/* Clip-space luminous dark studio backdrop */}
      <mesh renderOrder={-50} frustumCulled={false} material={backdropShaderMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>

      {/* Controlled Soft Studio Lighting (duplicate center spotlight removed) */}
      <ambientLight intensity={0.28} color="#f1f5f9" />

      {/* Four soft directional studio fills keeping all 12 cans vibrant & punchy */}
      <directionalLight position={[0.4, 2.2, 6.5]} intensity={1.18} color="#ffffff" />
      <directionalLight position={[-0.4, 2.0, -6.5]} intensity={1.0} color="#eef2ff" />
      <directionalLight position={[-6.2, 1.4, 0.4]} intensity={0.78} color="#eef2ff" />
      <directionalLight position={[6.2, 1.4, 0.4]} intensity={0.78} color="#eef2ff" />

      {/* Subtle chromatic rim accents */}
      <pointLight ref={rimLeftRef} position={[-3.8, 0.5, -2.0]} intensity={2.4} distance={12} color={palette.rim} />
      <pointLight ref={rimRightRef} position={[3.8, 0.3, -2.0]} intensity={2.0} distance={12} color={palette.secondary} />

      {/* Restrained Studio Softboxes (128 on mobile, 512 on desktop) */}
      <Environment resolution={isMobile ? 128 : 512} frames={1}>
        <color attach="background" args={['#030303']} />
        <Lightformer
          form="rect"
          intensity={1.15}
          position={[-5.2, 1.2, 2.8]}
          rotation={[0, Math.PI / 2.6, 0]}
          scale={[0.55, 6.8, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={1.05}
          position={[5.2, 1.1, 2.8]}
          rotation={[0, -Math.PI / 2.6, 0]}
          scale={[0.55, 6.8, 1]}
          color="#f8faff"
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          position={[-5.0, 1.0, -2.8]}
          rotation={[0, -Math.PI / 2.6, 0]}
          scale={[0.55, 6.8, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          position={[5.0, 1.0, -2.8]}
          rotation={[0, Math.PI / 2.6, 0]}
          scale={[0.55, 6.8, 1]}
          color="#f8faff"
        />
        <Lightformer
          form="ring"
          intensity={0.35}
          position={[0, 6.5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[3.8, 3.8, 1]}
          color="#e2e8f0"
        />
      </Environment>

      {/* Left & Right Soft White Overhead Spotlights (center spotlight removed to eliminate hotspot) */}
      {!isInspecting && (
        <>
          <spotLight
            position={[-2.2, 5.2, -0.4]}
            angle={0.48}
            penumbra={0.95}
            intensity={24}
            color="#f1f5ff"
            castShadow={!isMobile}
            shadow-mapSize-width={isMobile ? 512 : 2048}
            shadow-mapSize-height={isMobile ? 512 : 2048}
          />
          <spotLight position={[2.2, 5.2, -0.4]} angle={0.48} penumbra={0.95} intensity={24} color="#f1f5ff" />
        </>
      )}

      {/* Glossy Black Circular Metallic Platform with Continuous Glowing White LED Ring */}
      <group position={[0, ORBIT_FLOOR_Y, isInspecting ? 0 : ORBIT_CENTER_Z]}>
        {/* Seamless Pure-Black Studio Floor */}
        <mesh position={[0, -PLATFORM_HEIGHT - 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[8.0, 64]} />
          <meshStandardMaterial
            color="#020203"
            metalness={0.35}
            roughness={0.62}
            envMapIntensity={0.1}
            alphaMap={floorTex}
            transparent
            opacity={0.96}
            depthWrite={false}
          />
        </mesh>

        {/* Thick 3D Obsidian Metallic Platform */}
        {!isInspecting && (
          <group>
            <mesh position={[0, -PLATFORM_HEIGHT * 0.5, 0]} receiveShadow castShadow>
              <cylinderGeometry args={[radiusX + 0.54, radiusX + 0.64, PLATFORM_HEIGHT, 96]} />
              <meshPhysicalMaterial
                color="#090b0f"
                metalness={0.88}
                roughness={0.24}
                clearcoat={0.45}
                clearcoatRoughness={0.22}
                envMapIntensity={0.45}
              />
            </mesh>

            {/* Consistently Dark Charcoal-Black Platform Deck (zero white hotspot from any angle) */}
            <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <circleGeometry args={[radiusX + 0.5, 96]} />
              <meshPhysicalMaterial
                color="#060709"
                metalness={0.35}
                roughness={0.58}
                clearcoat={0}
                envMapIntensity={0.12}
              />
            </mesh>

            {/* Continuous Bright Glowing White Outer Perimeter LED Ring */}
            <mesh position={[0, 0.007, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[radiusX + 0.49, 0.016, 16, 128]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[radiusX + 0.49, 0.055, 12, 128]} />
              <meshBasicMaterial
                color="#dbeafe"
                transparent
                opacity={0.32}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>

            {/* Center Foreground Glowing White Ring Directly Under the Hero Can */}
            <mesh position={[0, 0.008, radiusZ]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.56, 0.012, 12, 64]} />
              <meshBasicMaterial color="#f8fafc" transparent opacity={0.92} />
            </mesh>
            <mesh position={[0, 0.006, radiusZ]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.56, 0.042, 12, 64]} />
              <meshBasicMaterial
                color="#dbeafe"
                transparent
                opacity={0.26}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* MODE A: 13-Edition Circular 3D Orbit (strictly hidden during Inspection -> ZERO duplicate/ghost cans) */}
      {!isInspecting && (
        <Suspense fallback={null}>
          <group>
            {PRODUCTS.map((prod, idx) => (
              <React.Fragment key={prod.id}>
                <group
                  ref={(el) => {
                    orbitCanRefs.current[idx] = el;
                  }}
                >
                  <RedBullCan3D
                    product={prod}
                    showPedestal={false}
                    onClick={() => {
                      if (dragState.current.movedDist <= 6) {
                        onSelectOrbitProduct(prod);
                        onInspectProduct(prod);
                      }
                    }}
                    onPointerOver={() => {
                      hoveredCanIdxRef.current = idx;
                      if (idx === centerCanIdxRef.current) {
                        document.body.style.cursor = 'pointer';
                      }
                    }}
                    onPointerOut={() => {
                      if (hoveredCanIdxRef.current === idx) hoveredCanIdxRef.current = null;
                      document.body.style.cursor = 'auto';
                    }}
                  />
                </group>
                <mesh
                  ref={(el) => {
                    canShadowRefs.current[idx] = el;
                  }}
                  rotation={[-Math.PI / 2, 0, 0]}
                >
                  <planeGeometry args={[1.05, 1.05]} />
                  <meshBasicMaterial
                    map={floorTex}
                    color={prod.glowColor}
                    transparent
                    opacity={0.22}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                  />
                </mesh>
              </React.Fragment>
            ))}
          </group>
        </Suspense>
      )}

      {/* MODE B: Single Isolated Foreground Studio Inspection (only ONE model at a time) */}
      {isInspecting && (
        <group scale={inspectScale}>
          <SelectedForegroundCan
            key={activeProduct.id}
            product={activeProduct}
            showPedestal={true}
            rotationTargetRef={selectedRotRef}
            onPointerOver={() => {
              document.body.style.cursor = 'grab';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          />
        </group>
      )}

      {/* Disable heavy multisampled EffectComposer/Bloom on mobile/touch GPUs for silky 60 FPS */}
      {!isMobile &&
        !(typeof window !== 'undefined' && (window.innerWidth < 768 || window.matchMedia?.('(pointer: coarse)').matches)) && (
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur intensity={0.08} luminanceThreshold={1.05} luminanceSmoothing={0.25} />
            <Vignette offset={0.28} darkness={0.36} />
          </EffectComposer>
        )}
    </>
  );
};

export const CircularCollectionStage: React.FC<CircularCollectionStageProps> = ({
  isVisible,
  ...props
}) => {
  const isMobileViewport =
    typeof window !== 'undefined' &&
    (window.innerWidth < 768 || window.matchMedia?.('(pointer: coarse)').matches);

  return (
    <Canvas
      frameloop={isVisible ? 'always' : 'demand'}
      shadows={!isMobileViewport}
      dpr={isMobileViewport ? [1, 1.25] : [1, 2.5]}
      camera={{ position: [0, 1.56, 7.45], fov: 32, near: 0.1, far: 35 }}
      gl={{
        antialias: !isMobileViewport,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.12,
      }}
      className="h-full w-full touch-pan-y cursor-grab active:cursor-grabbing"
    >
      <color attach="background" args={['#020203']} />
      <fog attach="fog" args={['#020203', 10.5, 22]} />
      <OrbitAndInspectScene {...props} />
    </Canvas>
  );
};
