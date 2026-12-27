import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { Navbar } from './components/layout/Navbar';
import { HeroSection } from './components/sections/HeroSection';
import { CircularShowcaseSection } from './components/sections/CircularShowcaseSection';
import { StageViewPreset } from './components/three/CircularCollectionStage';
import { CatalogueSection } from './components/sections/CatalogueSection';
import { RetroHistorySection } from './components/sections/RetroHistorySection';
import { CultureSection } from './components/sections/CultureSection';
import { AboutFooterSection } from './components/sections/AboutFooterSection';
import { CustomCursor } from './components/common/CustomCursor';
import { ScrollDebugHUD } from './components/common/ScrollDebugHUD';
import { CartProvider, useCart } from './context/CartContext';
import { CartDrawer } from './components/modals/CartDrawer';
import { ProductCategory, RedBullProduct, RegionCode } from './types/redbull';

const ProductDetailModal = lazy(() =>
  import('./components/modals/ProductDetailModal').then((m) => ({ default: m.ProductDetailModal }))
);
const SearchOverlay = lazy(() =>
  import('./components/modals/SearchOverlay').then((m) => ({ default: m.SearchOverlay }))
);
const RacingPage = lazy(() =>
  import('./components/sections/RacingPage').then((m) => ({ default: m.RacingPage }))
);

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

function AppContent() {
  const { lastAddedLabel, setDrawerOpen: setCartOpen } = useCart();
  const lenisRef = useRef<Lenis | null>(null);

  const [activeNav, setActiveNav] = useState('home');
  const [navbarScrolled, setNavbarScrolled] = useState(false);

  const [region, setRegion] = useState<RegionCode>('GLOBAL');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | ProductCategory>('ALL');
  const [selectedStageCanId, setSelectedStageCanId] = useState<string | null>(null);
  const [stageViewPreset, setStageViewPreset] = useState<StageViewPreset>('FRONT');
  const [stagePresetTrigger, setStagePresetTrigger] = useState<{
    preset: StageViewPreset;
    seq: number;
  }>({ preset: 'FRONT', seq: 0 });
  const [carouselStepSeq, setCarouselStepSeq] = useState({ delta: 0, seq: 0 });
  const [frontOrbitProductId, setFrontOrbitProductId] = useState('original');

  const [detailProduct, setDetailProduct] = useState<RedBullProduct | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleSelectStageCan = useCallback((id: string | null) => {
    setSelectedStageCanId(id);
    setStageViewPreset('FRONT');
    setStagePresetTrigger((s) => ({ preset: 'FRONT', seq: s.seq + 1 }));
  }, []);

  const handleChangeStageViewPreset = useCallback((preset: StageViewPreset) => {
    setStageViewPreset(preset === 'RESET' ? 'FRONT' : preset);
    setStagePresetTrigger((s) => ({ preset, seq: s.seq + 1 }));
  }, []);

  useEffect(() => {
    const isMobileTouch =
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;

    let cleanupScroll: () => void = () => {};

    if (isMobileTouch) {
      // Mobile: pure native touch scrolling — zero Lenis interception or duplicate rAF loops
      lenisRef.current = null;
      const onNativeScroll = () => {
        ScrollTrigger.update();
        setNavbarScrolled(window.scrollY > 36);
      };
      window.addEventListener('scroll', onNativeScroll, { passive: true });
      cleanupScroll = () => {
        window.removeEventListener('scroll', onNativeScroll);
      };
    } else {
      // Desktop: keep existing Lenis smooth wheel scrolling unchanged
      const lenis = new Lenis({
        duration: reducedMotion ? 0.1 : 1.45,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: !reducedMotion,
        wheelMultiplier: 0.8,
        touchMultiplier: 1.1,
      });
      lenisRef.current = lenis;

      const onLenisScroll = ({ scroll }: { scroll: number }) => {
        ScrollTrigger.update();
        setNavbarScrolled(scroll > 36);
      };
      lenis.on('scroll', onLenisScroll);

      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      cleanupScroll = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenisRef.current = null;
      };
    }

    const sectionIds = ['home', 'showcase', 'products', 'racing', 'story', 'experiences', 'about'];
    const sectionTriggers = sectionIds.map((id) =>
      ScrollTrigger.create({
        trigger: `#${id}`,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => setActiveNav(id),
        onEnterBack: () => setActiveNav(id),
      })
    );

    const onWindowLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onWindowLoad, { once: true });
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 500);

    // Smooth cinematic scroll-linked transition: 3D Orbital Hero -> F1 Racing
    const heroExitTween = reducedMotion
      ? null
      : gsap.to('#home', {
          opacity: 0.72,
          scale: 0.96,
          ease: 'none',
          scrollTrigger: {
            trigger: '#racing',
            start: 'top bottom',
            end: 'top 20%',
            scrub: 0.65,
          },
        });

    const racingEnterTween = reducedMotion
      ? null
      : gsap.fromTo(
          '#racing',
          { opacity: 0.85, y: 28 },
          {
            opacity: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: '#racing',
              start: 'top bottom',
              end: 'top 35%',
              scrub: 0.65,
            },
          }
        );

    return () => {
      window.clearTimeout(refreshTimer);
      window.removeEventListener('load', onWindowLoad);
      heroExitTween?.kill();
      racingEnterTween?.kill();
      sectionTriggers.forEach((t) => t.kill());
      cleanupScroll();
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!lenisRef.current) return;
    if (detailProduct || searchOpen) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [detailProduct, searchOpen]);

  const handleJump = useCallback((target: string | number) => {
    const lenis = lenisRef.current;
    if (typeof target === 'number') {
      const y = Math.max(0, (document.documentElement.scrollHeight - window.innerHeight) * target);
      if (lenis) lenis.scrollTo(y, { duration: 1.15 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
      return;
    }

    if (target === '#home') {
      if (lenis) lenis.scrollTo(0, { duration: 1.1 });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const el = document.querySelector(target);
    if (el) {
      if (lenis) lenis.scrollTo(el as HTMLElement, { duration: 1.15 });
      else el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="relative min-h-screen bg-[#050505] text-[#E8DFC9]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-[#E31837] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:text-white"
      >
        Skip to main content
      </a>

      <CustomCursor reducedMotion={reducedMotion} />
      <ScrollDebugHUD activeSection={activeNav} orbitProductId={frontOrbitProductId} />
      <div className="film-grain pointer-events-none fixed inset-0 z-30 opacity-60" />

      <Navbar
        activeNav={activeNav}
        scrolled={navbarScrolled}
        region={region}
        onChangeRegion={setRegion}
        onSelectCategoryJump={(cat) => setSelectedCategory(cat)}
        onNavigate={handleJump}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main id="main-content">
        {/* SECTION 01 — HOME HERO */}
        <HeroSection
          reducedMotion={reducedMotion}
          onJumpToSection={handleJump}
        />

        {/* SECTION 02 — INTERACTIVE 3D CAN ORBIT */}
        <CircularShowcaseSection
          selectedStageCanId={selectedStageCanId}
          onSelectStageCan={handleSelectStageCan}
          stageViewPreset={stageViewPreset}
          stagePresetTrigger={stagePresetTrigger}
          onChangeStageViewPreset={handleChangeStageViewPreset}
          carouselStepSeq={carouselStepSeq}
          onStepCarousel={(delta) => setCarouselStepSeq((s) => ({ delta, seq: s.seq + 1 }))}
          frontOrbitProductId={frontOrbitProductId}
          onActiveFrontProductChange={setFrontOrbitProductId}
          onOpenProductDetail={(prod) => setDetailProduct(prod)}
          onJumpToSection={handleJump}
          reducedMotion={reducedMotion}
        />

        {/* SECTION 03 — COMPLETE PRODUCT COLLECTION (INR ₹) */}
        <CatalogueSection
          region={region}
          onChangeRegion={setRegion}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onSelectProduct={(prod) => setDetailProduct(prod)}
        />

        {/* SECTIONS 04–06 — F1 RACING VIDEO, DRIVERS, TECHNOLOGY & CALENDAR */}
        <section id="racing" className="w-full scroll-mt-0">
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center bg-[#020612] font-mono text-xs uppercase tracking-[0.22em] text-[#60A5FA]">
                LOADING RED BULL RACING F1...
              </div>
            }
          >
            <RacingPage
              onBackHome={() => handleJump('#home')}
            />
          </Suspense>
        </section>

        {/* SECTION 07 — OUR STORY */}
        <RetroHistorySection reducedMotion={reducedMotion} />

        {/* SECTION 08 — EXPERIENCES */}
        <CultureSection />
      </main>

      {/* ABOUT / FAQ FOOTER */}
      <AboutFooterSection
        onJumpToSection={handleJump}
      />

      {/* SCENE 3 — ISOLATED PRODUCT DETAIL 3D STUDIO MODAL */}
      <AnimatePresence>
        {detailProduct && (
          <motion.div
            key="product-detail-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50"
          >
            <Suspense fallback={null}>
              <ProductDetailModal
                product={detailProduct}
                region={region}
                onClose={() => setDetailProduct(null)}
                onSwitchProduct={(prod) => setDetailProduct(prod)}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GLOBAL SEARCH OVERLAY */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            key="global-search-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50"
          >
            <Suspense fallback={null}>
              <SearchOverlay
                onClose={() => setSearchOpen(false)}
                onSelectProduct={(prod) => setDetailProduct(prod)}
                onJumpToSection={handleJump}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SHOPPING CART & INR CHECKOUT DRAWER */}
      <CartDrawer region={region} onBrowseCollection={() => handleJump('#products')} />

      {/* Added-to-Bag Subtle Toast */}
      <AnimatePresence>
        {lastAddedLabel && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={() => setCartOpen(true)}
            className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-[#111111]/95 px-4 py-2.5 font-mono text-xs text-[#E8DFC9] shadow-2xl backdrop-blur-md transition hover:border-[#E31837]"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E31837] text-white">
              <Check className="h-3 w-3" />
            </span>
            <span>Added {lastAddedLabel} · Open Bag</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
}
