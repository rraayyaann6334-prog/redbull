import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Eye,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PRODUCTS } from '../../data/products';
import { RedBullProduct } from '../../types/redbull';
import {
  CircularCollectionStage,
  EDITION_ATMOSPHERE,
  StageViewPreset,
} from '../three/CircularCollectionStage';
import { WebGLErrorBoundary } from '../common/WebGLErrorBoundary';
import { useCart } from '../../context/CartContext';
import { formatInr } from '../../utils/currency';
import { playSoftClick } from '../../utils/soundFx';

interface CircularShowcaseSectionProps {
  selectedStageCanId: string | null;
  onSelectStageCan: (id: string | null) => void;
  stageViewPreset: StageViewPreset;
  stagePresetTrigger: { preset: StageViewPreset; seq: number };
  onChangeStageViewPreset: (preset: StageViewPreset) => void;
  carouselStepSeq: { delta: number; seq: number };
  onStepCarousel: (delta: number) => void;
  frontOrbitProductId: string;
  onActiveFrontProductChange: (productId: string) => void;
  onOpenProductDetail: (product: RedBullProduct) => void;
  onJumpToSection: (target: string | number) => void;
  reducedMotion: boolean;
}

const VIEW_PRESETS: StageViewPreset[] = ['FRONT', 'SIDE', 'BACK', 'TOP', 'SPIN', 'RESET'];

export const CircularShowcaseSection: React.FC<CircularShowcaseSectionProps> = ({
  selectedStageCanId,
  onSelectStageCan,
  stageViewPreset,
  stagePresetTrigger,
  onChangeStageViewPreset,
  carouselStepSeq,
  onActiveFrontProductChange,
  onOpenProductDetail,
  onJumpToSection,
  reducedMotion,
}) => {
  const { addToCart } = useCart();
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  const [frontIndex, setFrontIndex] = useState(0);
  const [targetOrbitIndex, setTargetOrbitIndex] = useState(0);
  const [orbitTargetSeq, setOrbitTargetSeq] = useState(0);
  const [autoOrbit, setAutoOrbit] = useState(!reducedMotion);
  const [zoomDelta, setZoomDelta] = useState(0);

  const isInspecting = selectedStageCanId !== null;
  const activeProduct =
    (selectedStageCanId
      ? PRODUCTS.find((p) => p.id === selectedStageCanId)
      : undefined) || PRODUCTS[frontIndex];
  const displayIndex = PRODUCTS.findIndex((p) => p.id === activeProduct.id);
  const counterLabel = `${String((displayIndex >= 0 ? displayIndex : 0) + 1).padStart(2, '0')} / ${String(PRODUCTS.length).padStart(2, '0')}`;
  const atmosphere = EDITION_ATMOSPHERE[activeProduct.id] || {
    primary: activeProduct.glowColor,
    secondary: activeProduct.secondaryGlow,
    core: activeProduct.glowColor,
    rim: activeProduct.glowColor,
  };

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { rootMargin: '250px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setAutoOrbit(false);
    }
  }, [reducedMotion]);

  useEffect(() => {
    setZoomDelta(0);
  }, [selectedStageCanId]);

  useEffect(() => {
    onActiveFrontProductChange(activeProduct.id);
  }, [activeProduct.id, onActiveFrontProductChange]);

  const rotateOrbitToIndex = useCallback(
    (nextIdx: number) => {
      const normalized = ((nextIdx % PRODUCTS.length) + PRODUCTS.length) % PRODUCTS.length;
      setAutoOrbit(false);
      setFrontIndex(normalized);
      setTargetOrbitIndex(normalized);
      setOrbitTargetSeq((s) => s + 1);
      if (isInspecting) {
        onSelectStageCan(PRODUCTS[normalized].id);
      }
    },
    [isInspecting, onSelectStageCan]
  );

  // Sync keyboard / external carousel step events from App
  useEffect(() => {
    if (carouselStepSeq.seq === 0) return;
    rotateOrbitToIndex(displayIndex + carouselStepSeq.delta);
  }, [carouselStepSeq]);

  const handleFrontProductChange = useCallback((productId: string) => {
    const idx = PRODUCTS.findIndex((p) => p.id === productId);
    if (idx >= 0) setFrontIndex(idx);
  }, []);

  const handleEnterInspect = useCallback(
    (prod?: RedBullProduct) => {
      playSoftClick();
      const target = prod || activeProduct;
      const idx = PRODUCTS.findIndex((p) => p.id === target.id);
      if (idx >= 0) {
        setFrontIndex(idx);
        setTargetOrbitIndex(idx);
        setOrbitTargetSeq((s) => s + 1);
      }
      onSelectStageCan(target.id);
    },
    [activeProduct, onSelectStageCan]
  );

  const handleExitInspect = useCallback(() => {
    playSoftClick();
    setZoomDelta(0);
    onSelectStageCan(null);
  }, [onSelectStageCan]);

  const startingPrice = formatInr(activeProduct.sizeOptions[0]?.priceInr ?? 125);

  return (
    <section
      id="showcase"
      ref={sectionRef}
      aria-label="360-Degree Circular Red Bull Editions Orbit"
      className="relative w-full scroll-mt-4 overflow-hidden border-t border-white/10 bg-[#000000]"
    >
      {/* Pure Black Studio Vignette (matches reference image lighting) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 52% 48% at 50% 42%, rgba(210, 224, 255, 0.06) 0%, rgba(0, 0, 0, 0) 70%)',
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col px-5 pb-10 pt-28 sm:px-10 sm:pb-14 sm:pt-32">
        {/* Top Orbit Header Bar (cleanly below fixed Navbar, matches original circular showcase composition) */}
        <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-1.5 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#E31837]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: atmosphere.core }}
                />
                {isInspecting ? '360° PRODUCT INSPECTION' : 'SCENE 04 · 360° CIRCULAR SHOWCASE'}
              </span>

              {!isInspecting && !reducedMotion && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    playSoftClick();
                    setAutoOrbit((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0a0a0f]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#C8C8C8] transition hover:border-white/40 hover:text-white"
                >
                  {autoOrbit ? <Pause className="h-3 w-3 text-[#E31837]" /> : <Play className="h-3 w-3" />}
                  {autoOrbit ? 'AUTO ORBIT' : 'PAUSED'}
                </button>
              )}
            </div>

            <h2 className="font-display text-3xl uppercase leading-[0.94] tracking-tight text-white sm:text-5xl">
              {activeProduct.name}
            </h2>
            <p className="mt-1.5 font-editorial text-sm italic text-[#E8DFC9]/90 sm:text-base">
              {activeProduct.flavour} · {activeProduct.defaultSize} ·{' '}
              <span className="font-mono not-italic font-semibold text-white">{startingPrice}</span>{' '}
              · Drag horizontally to spin the orbit or click any can
            </p>
          </div>

          {isInspecting ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleExitInspect}
              className="inline-flex items-center gap-2 rounded-full border border-[#E8DFC9]/35 bg-[#0a0a0f]/85 px-5 py-2.5 font-mono text-xs uppercase tracking-[0.18em] text-[#E8DFC9] backdrop-blur-md transition hover:border-[#E31837] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              RETURN TO ORBIT
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous edition in orbit"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  playSoftClick();
                  rotateOrbitToIndex(displayIndex - 1);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#0a0a0f]/80 text-[#E8DFC9] backdrop-blur-md transition hover:border-white/55 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[60px] text-center font-mono text-xs tracking-[0.18em] text-[#E8DFC9]">
                {counterLabel}
              </span>
              <button
                type="button"
                aria-label="Next edition in orbit"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  playSoftClick();
                  rotateOrbitToIndex(displayIndex + 1);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#0a0a0f]/80 text-[#E8DFC9] backdrop-blur-md transition hover:border-white/55 hover:text-white"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Main 3D Stage: Unobstructed 13-Can Circular 3D Orbit OR Split Inspection Studio */}
        <div
          className={
            isInspecting
              ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center'
              : 'relative w-full'
          }
        >
          <div
            className={`relative overflow-hidden rounded-2xl ${
              isInspecting
                ? 'h-[390px] border border-white/10 sm:h-[470px] lg:col-span-7 lg:h-[570px]'
                : 'h-[470px] w-full sm:h-[540px] lg:h-[600px]'
            }`}
          >
            <WebGLErrorBoundary>
              <CircularCollectionStage
                activeProduct={activeProduct}
                isInspecting={isInspecting}
                autoOrbit={autoOrbit}
                targetOrbitIndex={targetOrbitIndex}
                orbitTargetSeq={orbitTargetSeq}
                stageViewPreset={stageViewPreset}
                stagePresetTrigger={stagePresetTrigger}
                zoomDelta={zoomDelta}
                onSelectOrbitProduct={(prod) => {
                  const idx = PRODUCTS.findIndex((p) => p.id === prod.id);
                  if (idx >= 0) {
                    setFrontIndex(idx);
                    setTargetOrbitIndex(idx);
                    setOrbitTargetSeq((s) => s + 1);
                  }
                }}
                onInspectProduct={handleEnterInspect}
                onFrontProductChange={handleFrontProductChange}
                isVisible={isVisible}
                reducedMotion={reducedMotion}
              />
            </WebGLErrorBoundary>

            {/* Reference Editorial Overlays inside the Orbit Canvas */}
            {!isInspecting && (
              <>
                {/* Left Editorial Headline with Signature Red Underline */}
                <div className="pointer-events-none absolute left-6 top-8 z-10 hidden max-w-[260px] lg:block">
                  <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/60">
                    THE RED BULL LINEUP
                  </div>
                  <div className="mt-1.5 font-display text-3xl uppercase leading-[0.95] tracking-wide text-white sm:text-4xl">
                    EXPLORE
                    <span className="block">ALL EDITIONS</span>
                  </div>
                  <div className="mt-3 h-[2px] w-14 rounded-full bg-[#E31837] shadow-[0_0_10px_rgba(227,24,55,0.65)]" />
                </div>

                {/* Right Editorial Intro + 360° VIEW Button */}
                <div className="pointer-events-none absolute right-6 top-8 z-10 hidden max-w-[240px] border-l border-white/20 pl-4 text-left lg:block">
                  <p className="text-xs leading-relaxed text-white/80">
                    From the Original to limited editions, discover the complete Red Bull range in 360°.
                  </p>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleEnterInspect()}
                    className="pointer-events-auto mt-3 inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/55 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white backdrop-blur-md transition hover:border-[#1a8cff] hover:bg-black/80"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#1a8cff]" />
                    360° VIEW
                  </button>
                </div>

                {/* Left / Right Minimal Orbit Arrow Controls */}
                <button
                  type="button"
                  aria-label="Previous edition"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    playSoftClick();
                    rotateOrbitToIndex(displayIndex - 1);
                  }}
                  className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition hover:border-white/70 hover:bg-black/80 sm:left-4 sm:h-10 sm:w-10"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next edition"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    playSoftClick();
                    rotateOrbitToIndex(displayIndex + 1);
                  }}
                  className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition hover:border-white/70 hover:bg-black/80 sm:right-4 sm:h-10 sm:w-10"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>

                {/* Minimal Bottom Center Pagination Dots */}
                <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur-md">
                  {PRODUCTS.map((prod, idx) => {
                    const isActive = idx === displayIndex;
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        aria-label={`Select ${prod.name}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          playSoftClick();
                          rotateOrbitToIndex(idx);
                        }}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          isActive
                            ? 'w-5 bg-[#E31837] shadow-[0_0_8px_#E31837]'
                            : 'w-1.5 bg-white/35 hover:bg-white/70'
                        }`}
                      />
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Inspection Dossier Side Panel */}
          {isInspecting && (
            <motion.div
              key={activeProduct.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-white/15 bg-[#0b0b10]/95 p-5 backdrop-blur-xl sm:p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8C8C8]">
                <span>{activeProduct.category}</span>
                <span className="font-semibold text-white">
                  {activeProduct.defaultSize} · {startingPrice}
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-3xl uppercase tracking-tight text-white sm:text-4xl">
                {activeProduct.name}
              </h2>
              <p className="mt-1 font-editorial text-lg italic text-[#E8DFC9]">
                {activeProduct.flavour}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#C8C8C8]/90">
                {activeProduct.description}
              </p>

              <div className="mt-4">
                <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C8C8]/65">
                  CAMERA ANGLE · DRAG OR SWIPE TO ROTATE 360°
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {VIEW_PRESETS.map((vp) => (
                    <button
                      key={vp}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        playSoftClick();
                        if (vp === 'RESET') setZoomDelta(0);
                        onChangeStageViewPreset(vp);
                      }}
                      className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                        vp !== 'RESET' && stageViewPreset === vp
                          ? 'bg-[#E31837] text-white'
                          : 'border border-white/15 bg-black/50 text-[#C8C8C8] hover:border-white/40 hover:text-white'
                      }`}
                    >
                      {vp}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Zoom in can"
                    title="Zoom In"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      playSoftClick();
                      setZoomDelta((z) => Math.max(-0.95, Number((z - 0.35).toFixed(2))));
                    }}
                    className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-full border border-white/15 bg-black/50 text-[#C8C8C8] transition hover:border-white/40 hover:text-white"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom out can"
                    title="Zoom Out"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      playSoftClick();
                      setZoomDelta((z) => Math.min(0.95, Number((z + 0.35).toFixed(2))));
                    }}
                    className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-full border border-white/15 bg-black/50 text-[#C8C8C8] transition hover:border-white/40 hover:text-white"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-y border-white/10 py-3 font-mono text-xs">
                <div>
                  <div className="text-[10px] text-[#C8C8C8]/65">ENERGY</div>
                  <div className="truncate font-semibold text-[#E8DFC9]">
                    {activeProduct.nutrition.energyKcal.split('(')[0].trim()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#C8C8C8]/65">SUGARS</div>
                  <div className="truncate font-semibold text-[#E8DFC9]">
                    {activeProduct.nutrition.sugars.split('(')[0].trim()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#C8C8C8]/65">CAFFEINE</div>
                  <div className="truncate font-semibold text-[#E8DFC9]">
                    {activeProduct.nutrition.caffeine.split('(')[0].trim()}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C8C8]/65">
                  SELECT EDITION ({counterLabel})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRODUCTS.map((prod, idx) => (
                    <button
                      key={prod.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        playSoftClick();
                        rotateOrbitToIndex(idx);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase transition ${
                        prod.id === activeProduct.id
                          ? 'border-white/60 bg-white/15 text-white'
                          : 'border-white/10 bg-black/40 text-[#C8C8C8]/75 hover:border-white/35'
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: prod.glowColor }}
                      />
                      {prod.shortName}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    playSoftClick();
                    addToCart(activeProduct, activeProduct.defaultSize, 1);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[#E8DFC9] transition hover:border-white/55"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  ADD · {startingPrice}
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    playSoftClick();
                    onOpenProductDetail(activeProduct);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#E31837] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#ff2244]"
                >
                  VIEW FULL DETAILS
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              {activeProduct.sourceAssetNotice && (
                <p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-200/85">
                  {activeProduct.sourceAssetNotice}
                </p>
              )}
            </motion.div>
          )}
        </div>

        {/* Dedicated Edition Selector & Action Bar Below Orbit */}
        {!isInspecting && (
          <div className="mt-4 flex flex-col items-center gap-4 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {PRODUCTS.map((prod, idx) => {
                const isActive = idx === displayIndex;
                const dotColor = EDITION_ATMOSPHERE[prod.id]?.core || prod.glowColor;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      playSoftClick();
                      rotateOrbitToIndex(idx);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition ${
                      isActive
                        ? 'border-white/75 bg-white/15 text-white shadow'
                        : 'border-white/15 bg-[#0c0c10] text-[#E8DFC9]/75 hover:border-white/40 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    {prod.shortName.toUpperCase()}
                  </button>
                );
              })}
            </div>

            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleEnterInspect()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#E31837] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-[0_10px_28px_rgba(227,24,55,0.42)] transition hover:bg-[#ff2244]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  INSPECT {activeProduct.shortName.toUpperCase()} · {startingPrice}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    playSoftClick();
                    addToCart(activeProduct, activeProduct.defaultSize, 1);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#111116] px-4 py-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[#E8DFC9] transition hover:border-white/55 hover:text-white"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  ADD TO CART
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    playSoftClick();
                    onOpenProductDetail(activeProduct);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-transparent px-4 py-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[#C8C8C8] transition hover:border-white/45 hover:text-white"
                >
                  DETAILS
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSoftClick();
                  onJumpToSection('#products');
                }}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/20 bg-[#111111] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#E8DFC9] transition hover:border-[#E31837]"
              >
                VIEW FULL CATALOGUE <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
