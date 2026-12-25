import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Archive, ArrowLeft, ArrowRight, Bookmark, MapPin, Sparkles, X } from 'lucide-react';
import { CULTURE_EXPERIENCES } from '../../data/experiences';
import { CultureExperience } from '../../types/redbull';
import { playSoftClick } from '../../utils/soundFx';

export const CultureSection: React.FC = () => {
  const [activeId, setActiveId] = useState(CULTURE_EXPERIENCES[0].id);
  const [selectedArchive, setSelectedArchive] = useState<CultureExperience | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const railRef = useRef<HTMLDivElement>(null);
  const targetScrollRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const isAnimatingRef = useRef(false);
  const pointerDragRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const syncRailMetrics = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const left = rail.scrollLeft;
    setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, left / maxScroll)) : 0);
    setCanScrollPrev(left > 4);
    setCanScrollNext(left < maxScroll - 4);
  }, []);

  const stepSmoothHorizontal = useCallback(() => {
    const rail = railRef.current;
    if (!rail) {
      isAnimatingRef.current = false;
      return;
    }
    const diff = targetScrollRef.current - rail.scrollLeft;
    if (Math.abs(diff) < 0.7) {
      rail.scrollLeft = targetScrollRef.current;
      syncRailMetrics();
      isAnimatingRef.current = false;
      return;
    }
    rail.scrollLeft += diff * 0.22;
    syncRailMetrics();
    rafRef.current = window.requestAnimationFrame(stepSmoothHorizontal);
  }, [syncRailMetrics]);

  const scrollRailTo = useCallback(
    (nextLeft: number) => {
      const rail = railRef.current;
      if (!rail) return;
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
      targetScrollRef.current = Math.min(maxScroll, Math.max(0, nextLeft));
      if (!isAnimatingRef.current) {
        isAnimatingRef.current = true;
        rafRef.current = window.requestAnimationFrame(stepSmoothHorizontal);
      }
    },
    [stepSmoothHorizontal]
  );

  // Horizontal wheel + trackpad scroll with boundary passthrough so page scroll NEVER gets trapped
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    targetScrollRef.current = rail.scrollLeft;
    syncRailMetrics();

    const onWheel = (e: WheelEvent) => {
      if (pointerDragRef.current.active) return;
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
      if (maxScroll <= 1) return;

      const horizontalDominant = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const rawDelta = horizontalDominant ? e.deltaX : e.deltaY;
      if (Math.abs(rawDelta) < 0.5) return;

      const unitScale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? rail.clientWidth : 1;
      const delta = rawDelta * unitScale;

      const cur = isAnimatingRef.current ? targetScrollRef.current : rail.scrollLeft;
      const goingRight = delta > 0;
      const atStart = cur <= 2;
      const atEnd = cur >= maxScroll - 2;

      if ((goingRight && !atEnd) || (!goingRight && !atStart)) {
        e.preventDefault();
        e.stopPropagation();
        scrollRailTo(cur + delta * (horizontalDominant ? 1 : 1.08));
      }
    };

    const onNativeScroll = () => {
      if (!isAnimatingRef.current) {
        targetScrollRef.current = rail.scrollLeft;
      }
      syncRailMetrics();
    };

    const onResize = () => {
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
      targetScrollRef.current = Math.min(maxScroll, rail.scrollLeft);
      syncRailMetrics();
    };

    rail.addEventListener('wheel', onWheel, { passive: false });
    rail.addEventListener('scroll', onNativeScroll, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      rail.removeEventListener('wheel', onWheel);
      rail.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('resize', onResize);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [scrollRailTo, syncRailMetrics]);

  // Desktop mouse drag interaction (mobile uses native touch-pan-x momentum)
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      isAnimatingRef.current = false;
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      pointerDragRef.current = {
        active: true,
        startX: e.clientX,
        startScrollLeft: rail.scrollLeft,
        moved: false,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDragRef.current.active) return;
      const dx = e.clientX - pointerDragRef.current.startX;
      if (Math.abs(dx) > 5) pointerDragRef.current.moved = true;
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
      const next = Math.min(maxScroll, Math.max(0, pointerDragRef.current.startScrollLeft - dx));
      rail.scrollLeft = next;
      targetScrollRef.current = next;
      syncRailMetrics();
    };

    const onPointerUp = () => {
      pointerDragRef.current.active = false;
    };

    rail.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      rail.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [syncRailMetrics]);

  const handleStep = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    playSoftClick();
    const stepSize = Math.max(360, Math.round(rail.clientWidth * 0.52));
    scrollRailTo(targetScrollRef.current + direction * stepSize);
  };

  const jumpToEra = (idx: number, id: string) => {
    setActiveId(id);
    playSoftClick();
    const rail = railRef.current;
    if (!rail) return;
    const card = rail.children[idx] as HTMLElement | undefined;
    if (card) {
      scrollRailTo(card.offsetLeft - 36);
    }
  };

  return (
    <section
      id="experiences"
      aria-label="Red Bull Interactive Vintage Archive Museum"
      className="relative overflow-x-clip border-t border-[#E8DFC9]/15 bg-[#050505] py-24 sm:py-32"
    >
      <div className="halftone-overlay pointer-events-none absolute inset-0 opacity-45" />

      {/* Archive Museum Header & Chronology Pills */}
      <div className="relative mx-auto max-w-7xl px-6 sm:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-8 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex items-center gap-2 border border-[#E31837]/60 bg-[#E31837]/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
              <Archive className="h-3.5 w-3.5" />
              INTERACTIVE HISTORICAL ARCHIVE · 1987–TODAY
            </span>
            <h2 className="mt-4 font-display text-5xl uppercase leading-[0.88] tracking-tight text-[#E8DFC9] sm:text-7xl">
              EXPERIENCE <span className="text-[#E31837]">THE ARCHIVE</span>
            </h2>
          </div>

          <p className="max-w-md font-editorial text-lg italic text-[#C8C8C8]/85">
            Scroll wheel, swipe trackpad, or drag across seven vintage motorsport & action-sport archive plates from 1987 to the global arena.
          </p>
        </div>

        {/* Chronology Era Selector + Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {CULTURE_EXPERIENCES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToEra(idx, item.id)}
                className={`rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition ${
                  activeId === item.id
                    ? 'border-[#E31837] bg-[#E31837] text-white shadow'
                    : 'border-white/15 bg-[#111111]/85 text-[#C8C8C8]/80 hover:border-white/45'
                }`}
              >
                {item.era}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#E31837] transition-[width] duration-150"
                style={{ width: `${Math.max(14, Math.round(scrollProgress * 100))}%` }}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Scroll archive left"
                disabled={!canScrollPrev}
                onClick={() => handleStep(-1)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                  canScrollPrev
                    ? 'border-white/25 bg-[#111111] text-[#E8DFC9] hover:border-white/60 hover:text-white'
                    : 'cursor-not-allowed border-white/10 bg-black/30 text-white/25'
                }`}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll archive right"
                disabled={!canScrollNext}
                onClick={() => handleStep(1)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                  canScrollNext
                    ? 'border-white/25 bg-[#111111] text-[#E8DFC9] hover:border-white/60 hover:text-white'
                    : 'cursor-not-allowed border-white/10 bg-black/30 text-white/25'
                }`}
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 35mm Sprocket Film Strip Top */}
      <div className="film-sprockets mt-6 h-3.5 w-full border-y border-[#E8DFC9]/15 bg-[#12100e] opacity-85" />

      {/* Horizontal Interactive Museum Plates */}
      <div
        ref={railRef}
        className="no-scrollbar flex cursor-grab select-none items-stretch gap-6 overflow-x-auto px-6 py-8 active:cursor-grabbing sm:px-10"
        style={{ touchAction: 'pan-x pan-y' }}
      >
        {CULTURE_EXPERIENCES.map((item, idx) => {
          const isPaper = idx % 2 === 1;
          return (
            <article
              key={item.id}
              data-cursor="ARCHIVE"
              onClick={() => {
                if (pointerDragRef.current.moved) return;
                setActiveId(item.id);
                setSelectedArchive(item);
              }}
              className={`group flex w-[86vw] shrink-0 cursor-pointer flex-col justify-between border p-5 transition-transform duration-300 hover:-translate-y-1 sm:w-[460px] lg:w-[500px] ${
                isPaper
                  ? 'halftone-dark border-[#C9BC9C] bg-[#E8DFC9] text-[#141210] shadow-[0_24px_55px_rgba(0,0,0,0.65)]'
                  : 'border-[#E8DFC9]/20 bg-[#111113] text-[#E8DFC9] shadow-[0_24px_55px_rgba(0,0,0,0.85)]'
              }`}
            >
              {/* Newspaper Stamp Header */}
              <div>
                <div className="flex items-center justify-between border-b border-current/20 pb-3 font-mono text-[10px] uppercase tracking-[0.22em]">
                  <span style={{ color: isPaper ? '#C9182B' : item.accentColor }}>{item.pillar}</span>
                  <span className="border border-current/25 px-2 py-0.5">{item.dateRange}</span>
                </div>

                {/* Archival Photography */}
                <div className="relative my-4 aspect-[16/10] w-full overflow-hidden border border-current/20 bg-black">
                  <img
                    src={item.image}
                    alt={item.title}
                    width={800}
                    height={500}
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-cover grayscale contrast-125 sepia-[0.12] transition duration-700 group-hover:scale-105 group-hover:grayscale-0"
                  />
                  <div className="absolute bottom-2 left-2 bg-[#050505]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#E8DFC9]">
                    <MapPin className="mr-1 inline h-3 w-3 text-[#E31837]" />
                    {item.location}
                  </div>
                </div>

                <div className="font-display text-3xl uppercase leading-[0.95] tracking-tight sm:text-4xl">
                  {item.title}
                </div>
                <p className="mt-1 font-editorial text-sm italic opacity-80">{item.subtitle}</p>
                <p className="mt-3 text-xs leading-relaxed opacity-90 sm:text-sm">
                  {item.editorialLead}
                </p>

                {/* Verified Museum Quick Fact Box */}
                <div className="mt-4 rounded-lg border border-current/15 bg-black/5 p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E31837]">
                    <Sparkles className="h-3 w-3" /> VERIFIED ARCHIVE FACT
                  </div>
                  <p className="mt-1 text-xs leading-relaxed opacity-85">{item.interestingFact}</p>
                </div>
              </div>

              {/* Bottom Stats & Dossier Trigger */}
              <div className="mt-5">
                <div className="grid grid-cols-3 gap-2 border-y border-current/15 py-2.5 font-mono text-[10px]">
                  {item.stats.map((st) => (
                    <div key={st.label}>
                      <div className="opacity-65">{st.label}</div>
                      <div className="mt-0.5 text-xs font-bold">{st.value}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                  <span className="truncate opacity-60">{item.imageCredit}</span>
                  <span className="ml-2 shrink-0 font-semibold text-[#E31837]">
                    INSPECT DOSSIER →
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* 35mm Sprocket Film Strip Bottom */}
      <div className="film-sprockets h-3.5 w-full border-y border-[#E8DFC9]/15 bg-[#12100e] opacity-85" />

      <div className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center justify-between gap-2 px-6 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8C8C8]/55 sm:px-10">
        <span>MOUSE WHEEL, TRACKPAD OR DRAG TO EXPLORE TIMELINE · CONTINUES NATURALLY AT EDGES</span>
        <span>CLICK ANY ARCHIVE PLATE FOR RELATED STORIES</span>
      </div>

      {/* Interactive Museum Archive File Modal */}
      {selectedArchive && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-5 backdrop-blur-lg"
          onClick={() => setSelectedArchive(null)}
        >
          <div
            className="halftone-dark relative max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#C9BC9C] bg-[#E8DFC9] p-6 text-[#141210] shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedArchive(null)}
              aria-label="Close archive file"
              className="absolute right-4 top-4 rounded-full border border-[#141210]/30 p-1.5 text-[#141210] hover:bg-[#141210] hover:text-[#E8DFC9]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#E31837]">
              {selectedArchive.pillar} · {selectedArchive.dateRange}
            </div>
            <h3 className="mt-2 font-display text-4xl uppercase leading-none text-[#141210] sm:text-5xl">
              {selectedArchive.title}
            </h3>
            <p className="mt-1 font-editorial text-base italic text-[#141210]/80">
              {selectedArchive.subtitle}
            </p>

            <div className="my-5 aspect-[16/9] w-full overflow-hidden border border-[#141210]/20 bg-black">
              <img
                src={selectedArchive.image}
                alt={selectedArchive.title}
                className="h-full w-full object-cover"
              />
            </div>

            <p className="text-sm leading-relaxed text-[#141210]/90">
              {selectedArchive.editorialLead}
            </p>

            <div className="mt-4 border-l-2 border-[#E31837] bg-black/5 p-3">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#E31837]">
                VERIFIED FACT
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#141210]/90">
                {selectedArchive.interestingFact}
              </p>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#141210]/70">
                <Bookmark className="h-3 w-3 text-[#E31837]" /> RELATED STORIES IN THIS ERA
              </div>
              <ul className="space-y-1.5">
                {selectedArchive.relatedStories.map((story) => (
                  <li
                    key={story}
                    className="rounded border border-[#141210]/15 bg-white/40 px-3 py-2 text-xs text-[#141210]/90"
                  >
                    {story}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#141210]/15 pt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#141210]/70">
              <span>{selectedArchive.location}</span>
              <span>{selectedArchive.imageCredit}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
