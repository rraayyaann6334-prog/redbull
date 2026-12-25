import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  Pause,
  Play,
  ShoppingBag,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PRODUCTS, REGIONS } from '../../data/products';
import { RedBullProduct, RegionCode } from '../../types/redbull';
import { useCart } from '../../context/CartContext';
import { formatInr } from '../../utils/currency';
import { SelectedForegroundCan } from '../three/SelectedForegroundCan';
import { StudioLighting } from '../three/StudioLighting';

interface ProductDetailModalProps {
  product: RedBullProduct;
  region: RegionCode;
  onClose: () => void;
  onSwitchProduct: (product: RedBullProduct) => void;
}

type DetailTab = 'OVERVIEW' | 'INGREDIENTS' | 'NUTRITION' | 'PACKAGING';
type CameraPreset = 'FRONT' | 'SIDE' | 'BACK' | 'TOP' | 'SPIN' | 'RESET';

const TABS: DetailTab[] = ['OVERVIEW', 'INGREDIENTS', 'NUTRITION', 'PACKAGING'];

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; label: string }> = {
  FRONT: { pos: [0, 0.06, 3.65], label: 'FRONT' },
  SIDE: { pos: [3.65, 0.06, 0.0], label: 'SIDE' },
  BACK: { pos: [0, 0.06, -3.65], label: 'BACK' },
  TOP: { pos: [0.0, 3.45, 0.72], label: 'TOP' },
  SPIN: { pos: [0, 0.06, 3.65], label: 'SPIN' },
  RESET: { pos: [0, 0.06, 3.65], label: 'RESET' },
};

const StudioRig: React.FC<{
  product: RedBullProduct;
  modelUrl: string;
  auraMode: boolean;
  autoSpin: boolean;
  presetTrigger: { preset: CameraPreset; zoomDelta: number; seq: number };
}> = ({ product, modelUrl, auraMode, autoSpin, presetTrigger }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const primaryRef = useRef(new THREE.Color(product.glowColor));
  const secondaryRef = useRef(new THREE.Color(product.secondaryGlow));

  // Spherical camera interpolation prevents clipping straight through the cylinder on FRONT -> BACK
  const targetSpherical = useRef<THREE.Spherical | null>(null);
  const rotationRef = useRef({
    yaw: 0,
    pitch: 0,
    baseYaw: 0,
    basePitch: 0.04,
    continuousSpin: false,
  });

  useEffect(() => {
    primaryRef.current.set(auraMode ? product.glowColor : '#064DFF');
    secondaryRef.current.set(auraMode ? product.secondaryGlow : '#E31837');
  }, [product, auraMode]);

  useEffect(() => {
    rotationRef.current.continuousSpin = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    rotationRef.current.yaw = 0;
    rotationRef.current.pitch = 0;
    rotationRef.current.baseYaw = 0;
    rotationRef.current.basePitch = 0.04;
  }, [product.id]);

  useEffect(() => {
    if (presetTrigger.seq === 0) return;
    if (presetTrigger.zoomDelta !== 0) {
      const sph = new THREE.Spherical().setFromVector3(camera.position);
      sph.radius = THREE.MathUtils.clamp(sph.radius + presetTrigger.zoomDelta, 2.3, 5.4);
      targetSpherical.current = sph;
      return;
    }
    const p = CAMERA_PRESETS[presetTrigger.preset];
    targetSpherical.current = new THREE.Spherical().setFromVector3(new THREE.Vector3(...p.pos));
    rotationRef.current.yaw = 0;
    rotationRef.current.pitch = 0;
    rotationRef.current.baseYaw = 0;
    rotationRef.current.basePitch = 0.04;
  }, [presetTrigger, camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (targetSpherical.current) {
      const cur = new THREE.Spherical().setFromVector3(camera.position);
      const tgt = targetSpherical.current;
      const dTheta = Math.atan2(Math.sin(tgt.theta - cur.theta), Math.cos(tgt.theta - cur.theta));
      const lerpAmt = Math.min(1, dt * 6.5);
      cur.radius = THREE.MathUtils.lerp(cur.radius, tgt.radius, lerpAmt);
      cur.phi = THREE.MathUtils.lerp(cur.phi, tgt.phi, lerpAmt);
      cur.theta = cur.theta + dTheta * lerpAmt;

      camera.position.setFromSpherical(cur);
      if (controlsRef.current) controlsRef.current.update();

      if (
        Math.abs(cur.radius - tgt.radius) < 0.02 &&
        Math.abs(cur.phi - tgt.phi) < 0.015 &&
        Math.abs(dTheta) < 0.015
      ) {
        camera.position.setFromSpherical(tgt);
        targetSpherical.current = null;
      }
    }
  });

  const studioScale = modelUrl.includes('355') ? 1.26 : modelUrl.includes('shot') ? 1.56 : 1.38;

  return (
    <>
      <StudioLighting targetPrimaryColor={primaryRef} targetSecondaryColor={secondaryRef} haloZ={-6.5} />
      <group scale={studioScale}>
        <SelectedForegroundCan
          key={product.id}
          product={product}
          modelOverride={modelUrl}
          showPedestal
          rotationTargetRef={rotationRef}
        />
      </group>
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        dampingFactor={0.055}
        minDistance={2.3}
        maxDistance={5.4}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI * 0.85}
        onStart={() => {
          targetSpherical.current = null;
        }}
      />
    </>
  );
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  region,
  onClose,
  onSwitchProduct,
}) => {
  const { addToCart, setDrawerOpen } = useCart();
  const [activeTab, setActiveTab] = useState<DetailTab>('OVERVIEW');
  const [selectedSize, setSelectedSize] = useState(product.defaultSize);
  const [auraMode, setAuraMode] = useState(true);
  const [autoSpin, setAutoSpin] = useState(false);
  const [presetTrigger, setPresetTrigger] = useState<{
    preset: CameraPreset;
    zoomDelta: number;
    seq: number;
  }>({ preset: 'FRONT', zoomDelta: 0, seq: 0 });
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setSelectedSize(product.defaultSize);
    setActiveTab('OVERVIEW');
    setAutoSpin(false);
    setPresetTrigger((s) => ({ preset: 'FRONT', zoomDelta: 0, seq: s.seq + 1 }));
    setJustAdded(false);
  }, [product]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const currentIdx = PRODUCTS.findIndex((p) => p.id === product.id);
  const prevProduct = PRODUCTS[(currentIdx - 1 + PRODUCTS.length) % PRODUCTS.length];
  const nextProduct = PRODUCTS[(currentIdx + 1) % PRODUCTS.length];
  const relatedProducts = [
    PRODUCTS[(currentIdx + 1) % PRODUCTS.length],
    PRODUCTS[(currentIdx + 2) % PRODUCTS.length],
    PRODUCTS[(currentIdx + 3) % PRODUCTS.length],
  ];
  const regionalStatus = product.regions[region];
  const activeSizeMeta =
    product.sizeOptions.find((s) => s.label === selectedSize) || product.sizeOptions[0];

  const handleAdd = () => {
    addToCart(product, selectedSize, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#050505]/96 backdrop-blur-2xl lg:flex-row lg:overflow-hidden"
    >
      {/* LEFT SIDE (52%): Full 3D Product Inspection Studio */}
      <div className="relative h-[56vh] min-h-[410px] w-full shrink-0 border-b border-white/10 lg:h-full lg:w-[52%] lg:border-b-0 lg:border-r">
        <div
          className="pointer-events-none absolute inset-0 opacity-45 transition-all duration-700"
          style={{
            background: auraMode
              ? `radial-gradient(circle at 50% 48%, ${product.glowColor}66 0%, ${product.secondaryGlow}22 40%, transparent 72%)`
              : 'radial-gradient(circle at 50% 48%, rgba(6,77,255,0.28) 0%, transparent 70%)',
          }}
        />

        {/* Top Left Back-to-Products Control */}
        <div className="absolute left-5 top-5 z-20 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#050505]/85 px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-[#E8DFC9] backdrop-blur-md transition hover:border-[#E31837] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            BACK TO PRODUCTS
          </button>
        </div>

        {/* Top Right Studio Mode & Spin Controls */}
        <div className="absolute right-5 top-5 z-20 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#050505]/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#E8DFC9] backdrop-blur-md transition hover:border-white/40"
          >
            {autoSpin ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {autoSpin ? 'PAUSE' : 'SPIN'}
          </button>
          <button
            type="button"
            onClick={() => setAuraMode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#050505]/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#E8DFC9] backdrop-blur-md transition hover:border-white/40"
          >
            <Sparkles className="h-3 w-3" style={{ color: product.glowColor }} />
            {auraMode ? 'FLAVOUR ENV' : 'STUDIO DARK'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product studio"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#050505]/80 text-[#E8DFC9] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.06, 3.65], fov: 36 }}
          gl={{
            antialias: true,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
        >
          <StudioRig
            product={product}
            modelUrl={activeSizeMeta?.modelUrl || product.modelUrl}
            auraMode={auraMode}
            autoSpin={autoSpin}
            presetTrigger={presetTrigger}
          />
        </Canvas>

        {/* Bottom Camera Presets + Zoom Controls */}
        <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-[#050505]/85 p-1 backdrop-blur-md">
            {(['FRONT', 'SIDE', 'BACK', 'TOP', 'SPIN', 'RESET'] as CameraPreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  if (preset === 'SPIN') {
                    setAutoSpin((v) => !v);
                  } else {
                    setAutoSpin(false);
                  }
                  setPresetTrigger((s) => ({
                    preset,
                    zoomDelta: 0,
                    seq: s.seq + 1,
                  }));
                }}
                className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                  ((preset === 'SPIN' && autoSpin) ||
                    (preset !== 'RESET' &&
                      preset !== 'SPIN' &&
                      !autoSpin &&
                      (presetTrigger.preset === preset ||
                        (preset === 'FRONT' && presetTrigger.preset === 'RESET')) &&
                      presetTrigger.zoomDelta === 0))
                    ? 'bg-[#E31837] text-white'
                    : 'text-[#C8C8C8] hover:text-white'
                }`}
              >
                {CAMERA_PRESETS[preset].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#050505]/85 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() =>
                setPresetTrigger((s) => ({ ...s, zoomDelta: -0.55, seq: s.seq + 1 }))
              }
              aria-label="Zoom in"
              className="rounded-full p-1.5 text-[#C8C8C8] hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setPresetTrigger((s) => ({ ...s, zoomDelta: 0.55, seq: s.seq + 1 }))
              }
              aria-label="Zoom out"
              className="rounded-full p-1.5 text-[#C8C8C8] hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE (48%): Product Name, Cart Selection & Animated Tabs */}
      <div className="flex flex-1 flex-col justify-between overflow-y-auto p-6 sm:p-10 lg:p-12">
        <div>
          {/* Breadcrumbs & Close */}
          <div className="flex items-center justify-between gap-4">
            <nav aria-label="Breadcrumb" className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C8C8]/65">
              <span>HOME</span>
              <span className="mx-1.5">/</span>
              <span>PRODUCTS</span>
              <span className="mx-1.5">/</span>
              <span className="text-[#E8DFC9]">{product.shortName}</span>
            </nav>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#C8C8C8] transition hover:border-white hover:text-white lg:flex"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white"
              style={{
                backgroundColor: `${product.glowColor}33`,
                border: `1px solid ${product.glowColor}`,
              }}
            >
              {product.category}
            </span>
            {regionalStatus.available ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-[10px] text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Available ({region})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 font-mono text-[10px] text-amber-300">
                <Info className="h-3 w-3" /> Regional Variant
              </span>
            )}
          </div>

          {product.sourceAssetNotice && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-200/90">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>{product.sourceAssetNotice}</span>
            </div>
          )}

          <h1 className="mt-3 font-display text-4xl uppercase leading-[0.92] tracking-tight text-[#E8DFC9] sm:text-5xl">
            {product.name}
          </h1>
          <p className="mt-1.5 font-editorial text-xl italic text-[#C8C8C8]">{product.flavour}</p>

          {/* Format Picker + Add to Cart Bar */}
          <div className="mt-6 rounded-2xl border border-white/15 bg-[#111111]/85 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {product.sizeOptions.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSelectedSize(opt.label)}
                    className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] transition ${
                      selectedSize === opt.label
                        ? 'bg-[#E8DFC9] font-semibold text-[#050505]'
                        : 'border border-white/15 bg-black/40 text-[#C8C8C8] hover:border-white/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="font-mono text-lg font-semibold text-[#E8DFC9]">
                {formatInr(activeSizeMeta ? activeSizeMeta.priceInr : 125)}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#E31837] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_8px_28px_rgba(227,24,55,0.4)] transition hover:bg-[#ff2244]"
              >
                <ShoppingBag className="h-4 w-4" />
                {justAdded ? 'ADDED TO BAG' : 'ADD TO CART'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setDrawerOpen(true);
                }}
                className="rounded-full border border-white/20 px-4 py-3 font-mono text-xs uppercase tracking-[0.16em] text-[#E8DFC9] transition hover:border-white/50"
              >
                VIEW BAG
              </button>
            </div>
          </div>

          {/* Animated Tabs: OVERVIEW / INGREDIENTS / NUTRITION / PACKAGING */}
          <div className="mt-7 flex flex-wrap gap-5 border-b border-white/10">
            {TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`relative pb-3 font-mono text-xs uppercase tracking-[0.18em] transition ${
                    isActive ? 'text-[#E8DFC9]' : 'text-[#C8C8C8]/55 hover:text-[#E8DFC9]'
                  }`}
                >
                  {tab}
                  {isActive && (
                    <motion.span
                      layoutId="product-detail-tab-underline"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E31837]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Panels */}
          <div className="mt-5">
            {activeTab === 'OVERVIEW' && (
              <motion.div
                key="tab-overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <p className="text-sm leading-relaxed text-[#C8C8C8]/90 sm:text-base">
                  {product.description}
                </p>

                <div className="grid grid-cols-3 gap-3 rounded-xl border border-white/10 bg-[#111111]/80 p-4 font-mono">
                  <div>
                    <div className="text-[10px] text-[#C8C8C8]/60">CAFFEINE</div>
                    <div className="mt-1 text-lg font-semibold text-[#E8DFC9]">
                      {product.nutrition.caffeine}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#C8C8C8]/60">TAURINE</div>
                    <div className="mt-1 text-lg font-semibold text-[#E8DFC9]">
                      {product.nutrition.taurine}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#C8C8C8]/60">ENERGY</div>
                    <div className="mt-1 text-lg font-semibold text-[#E8DFC9]">
                      {product.nutrition.energyKcal}
                    </div>
                  </div>
                </div>

                <ul className="space-y-2">
                  {product.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-sm text-[#E8DFC9]/90">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: product.glowColor }}
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}

            {activeTab === 'INGREDIENTS' && (
              <motion.div
                key="tab-ingredients"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C8C8C8]/65">
                  VERIFIED FORMULATION ({product.nutrition.servingLabel})
                  {selectedSize !== product.defaultSize ? ` · FORMAT: ${selectedSize.toUpperCase()}` : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.ingredients.map((ing) => (
                    <span
                      key={ing}
                      className="rounded-lg border border-white/10 bg-[#111111] px-3 py-2 text-xs text-[#E8DFC9]"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
                <div className="rounded-xl border border-white/10 bg-[#111111]/60 p-4">
                  <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#C8C8C8]/70">
                    B-GROUP VITAMIN MATRIX
                  </div>
                  <p className="mt-1.5 text-sm text-[#E8DFC9]">
                    {product.nutrition.vitamins.join(' · ')}
                  </p>
                </div>
              </motion.div>
            )}

            {activeTab === 'NUTRITION' && (
              <motion.div
                key="tab-nutrition"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="overflow-hidden rounded-xl border border-white/15 bg-[#111111]/85"
              >
                <div className="border-b border-white/10 bg-white/5 px-4 py-3 font-mono text-xs uppercase tracking-[0.18em] text-[#E8DFC9]">
                  <div>VERIFIED NUTRITION FACTS · PER {product.nutrition.servingLabel}</div>
                  {selectedSize !== product.defaultSize && (
                    <div className="mt-1 text-[10px] text-[#C8C8C8]/70">
                      SELECTED FORMAT: {selectedSize.toUpperCase()} (REFERENCE SERVING: {product.nutrition.servingLabel})
                    </div>
                  )}
                </div>
                <div className="divide-y divide-white/10 px-4 font-mono text-xs">
                  {[
                    ['Energy', `${product.nutrition.energyKcal} (${product.nutrition.energyKj})`],
                    ['Total Fat', product.nutrition.totalFat],
                    ['Total Carbohydrates', product.nutrition.carbohydrates],
                    ['Of Which Sugars', product.nutrition.sugars],
                    ['Protein', product.nutrition.protein],
                    ['Sodium / Salt', product.nutrition.sodium],
                    ['Caffeine', product.nutrition.caffeine],
                    ['Taurine', product.nutrition.taurine],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-2.5">
                      <span className="text-[#C8C8C8]/75">{k}</span>
                      <span className="font-semibold text-[#E8DFC9]">{v}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'PACKAGING' && (
              <motion.div
                key="tab-packaging"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#111111] p-4 font-mono text-xs">
                  <img
                    src={`/renders/${product.id}.png`}
                    alt={`${product.name} studio photograph`}
                    width={64}
                    height={102}
                    className="h-24 w-[60px] shrink-0 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[#C8C8C8]/65">CAN FORMATS & OPTIONS</div>
                    <div className="mt-1 text-sm text-[#E8DFC9]">{product.sizes.join(' · ')}</div>
                    <div className="mt-3 text-[#C8C8C8]/65">CONSTRUCTION & RECYCLABILITY</div>
                    <div className="mt-1 text-sm text-[#E8DFC9]">
                      100% infinitely recyclable brushed aluminum slim beverage can with stay-on pull tab.
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#111111] p-4">
                  <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C8C8]/70">
                    <span>STUDIO REFERENCE VIEWS (0° · 90° · 180°)</span>
                    {product.id !== 'original' && (
                      <span className="text-[#E31837]">REAR: PLACEHOLDER</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        ['front', '0° FRONT'],
                        ['side', '90° SIDE'],
                        ['back', product.id === 'original' ? '180° BACK' : '180° BACK*'],
                      ] as const
                    ).map(([viewKey, label]) => (
                      <div
                        key={viewKey}
                        className="flex flex-col items-center rounded-lg border border-white/10 bg-[#050507] p-2"
                      >
                        <img
                          src={`/products/${product.id}/${viewKey}.png`}
                          alt={`${product.name} ${label}`}
                          width={160}
                          height={240}
                          loading="lazy"
                          className="h-28 w-auto object-contain"
                        />
                        <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#C8C8C8]/75">
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#111111] p-4">
                  <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#C8C8C8]/70">
                    MARKET AVAILABILITY
                  </div>
                  <div className="space-y-2.5">
                    {REGIONS.map((r) => {
                      const info = product.regions[r.code];
                      return (
                        <div
                          key={r.code}
                          className="flex items-start justify-between gap-3 border-b border-white/5 pb-2 last:border-b-0 last:pb-0"
                        >
                          <span className="font-mono text-xs font-semibold text-[#E8DFC9]">
                            {r.label}
                          </span>
                          <span
                            className={`text-right text-xs ${
                              info.available ? 'text-emerald-300' : 'text-amber-300/85'
                            }`}
                          >
                            {info.note}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Related Products Preview Strip (real product photography cutouts) */}
        <div className="mt-7 border-t border-white/10 pt-5">
          <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8C8C8]/60">
            RELATED EDITIONS
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {relatedProducts.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSwitchProduct(rel)}
                className="group flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#111111]/75 p-2 text-left transition hover:border-white/35"
              >
                <img
                  src={`/renders/${rel.id}.png`}
                  alt={rel.name}
                  width={36}
                  height={58}
                  className="h-14 w-9 shrink-0 object-contain transition-transform group-hover:scale-110"
                />
                <div className="min-w-0">
                  <div className="truncate font-display text-sm uppercase leading-none text-[#E8DFC9]">
                    {rel.shortName}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-[#C8C8C8]/65">
                    {rel.flavour.split('(')[0].trim()}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Prev/Next Product Navigation */}
        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={() => onSwitchProduct(prevProduct)}
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#C8C8C8] transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {prevProduct.shortName}
          </button>

          <button
            type="button"
            onClick={() => onSwitchProduct(nextProduct)}
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#C8C8C8] transition hover:text-white"
          >
            {nextProduct.shortName}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
