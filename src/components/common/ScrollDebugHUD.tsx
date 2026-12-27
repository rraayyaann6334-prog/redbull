import React, { useEffect, useRef, useState } from 'react';

interface ScrollDebugHUDProps {
  activeSection: string;
  orbitProductId: string;
}

export const ScrollDebugHUD: React.FC<ScrollDebugHUDProps> = ({
  activeSection,
  orbitProductId,
}) => {
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState({
    scrollY: 0,
    progress: 0,
    heroProgress: 0,
    fps: 60,
    isMobile: false,
  });

  const frameCountRef = useRef(0);
  const lastFpsTimeRef = useRef(performance.now());

  useEffect(() => {
    if (!open) return;

    let rafId = 0;
    const isMobile =
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;

    const tick = (now: number) => {
      frameCountRef.current += 1;
      const elapsed = now - lastFpsTimeRef.current;

      if (elapsed >= 250) {
        const fps = Math.round((frameCountRef.current * 1000) / elapsed);
        frameCountRef.current = 0;
        lastFpsTimeRef.current = now;

        const scrollY = window.scrollY;
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const progress = Math.max(0, Math.min(1, scrollY / maxScroll));

        const heroEl = document.getElementById('home');
        let heroProgress = 0;
        if (heroEl) {
          const rect = heroEl.getBoundingClientRect();
          const heroScrollable = Math.max(
            1,
            heroEl.offsetHeight - window.innerHeight
          );
          heroProgress = Math.max(0, Math.min(1, -rect.top / heroScrollable));
        }

        setStats({
          scrollY: Math.round(scrollY),
          progress: Number((progress * 100).toFixed(1)),
          heroProgress: Number((heroProgress * 100).toFixed(1)),
          fps,
          isMobile,
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-3 left-3 z-[90] rounded-full border border-white/20 bg-black/80 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-white/80 backdrop-blur-md hover:border-[#E31837] hover:text-white"
      >
        DEBUG
      </button>
    );
  }

  return (
    <div className="fixed bottom-3 left-3 z-[90] w-56 rounded-lg border border-white/20 bg-black/85 p-3 font-mono text-[10px] leading-relaxed text-white/90 backdrop-blur-md">
      <div className="mb-1.5 flex items-center justify-between border-b border-white/10 pb-1">
        <span className="font-semibold text-[#E31837]">SCROLL / 3D DEBUG</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-white/60 hover:text-white"
        >
          ✕
        </button>
      </div>
      <div>MODE: {stats.isMobile ? 'NATIVE TOUCH' : 'LENIS DESKTOP'}</div>
      <div>FPS: {stats.fps}</div>
      <div>SCROLL Y: {stats.scrollY}px</div>
      <div>PAGE PROG: {stats.progress}%</div>
      <div>HERO PROG: {stats.heroProgress}%</div>
      <div>SECTION: {activeSection.toUpperCase()}</div>
      <div>ORBIT CAN: {orbitProductId}</div>
    </div>
  );
};
