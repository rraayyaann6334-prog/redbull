import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, MapPin, Quote, X } from 'lucide-react';
import { HISTORY_MILESTONES } from '../../data/history';
import { HistoryMilestone } from '../../types/redbull';
import { playSoftClick } from '../../utils/soundFx';

interface RetroHistorySectionProps {
  reducedMotion: boolean;
}

export const RetroHistorySection: React.FC<RetroHistorySectionProps> = ({ reducedMotion }) => {
  const [activeId, setActiveId] = useState(HISTORY_MILESTONES[0].id);
  const [readerItem, setReaderItem] = useState<HistoryMilestone | null>(null);

  const jumpToChapter = (id: string) => {
    setActiveId(id);
    playSoftClick();
    const el = document.getElementById(`story-plate-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    }
  };

  return (
    <section
      id="story"
      aria-label="Our Story — Documentary Broadsheet"
      className="relative overflow-x-clip border-t border-[#E8DFC9]/15 bg-[#080706] py-24 text-[#E8DFC9] sm:py-32"
    >
      {/* Vintage Halftone Magazine Backdrop */}
      <div className="halftone-overlay pointer-events-none absolute inset-0 opacity-65" />

      <div className="relative mx-auto max-w-7xl px-6 sm:px-10">
        {/* Documentary Magazine Masthead */}
        <div className="border-b border-[#E8DFC9]/20 pb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 border border-[#E31837]/60 bg-[#E31837]/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
              <BookOpen className="h-3.5 w-3.5" />
              DOCUMENTARY MONOGRAPH · 01–07 CHRONICLE
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E8DFC9]/60">
              FUSCHL AM SEE · SALZBURG · GLOBAL HERITAGE
            </span>
          </div>

          <h2 className="mt-4 font-editorial text-5xl font-bold uppercase leading-[0.9] tracking-tight text-[#E8DFC9] sm:text-7xl">
            THE STORY BEHIND <span className="text-[#E31837]">THE WINGS.</span>
          </h2>
          <p className="mt-4 max-w-2xl font-editorial text-lg italic text-[#C8C8C8]/85 sm:text-xl">
            Seven documentary chapters tracing how a regional tonic encountered in Bangkok reshaped global beverage craft, motorsport engineering, and modern athleticism.
          </p>
        </div>

        {/* Magazine Two-Column Layout: Sticky Left Index + Right Editorial Spreads */}
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          {/* Left Sticky Documentary Chapter Rail */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 space-y-2 rounded-2xl border border-[#E8DFC9]/15 bg-[#100e0c]/95 p-4 backdrop-blur-md">
              <div className="border-b border-[#E8DFC9]/15 pb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#E8DFC9]/65">
                CHAPTER DIRECTORY
              </div>
              {HISTORY_MILESTONES.map((ch) => {
                const isActive = ch.id === activeId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpToChapter(ch.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      isActive
                        ? 'bg-[#E31837] text-white shadow-lg'
                        : 'text-[#E8DFC9]/80 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="font-display text-2xl leading-none">{ch.chapterCode}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-mono text-[10px] uppercase tracking-[0.16em] opacity-85">
                        {ch.year}
                      </div>
                      <div className="truncate font-editorial text-sm font-semibold">
                        {ch.title.replace(/^\d+\s*[–-]\s*/, '')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Column: Seven Vertical Documentary Magazine Spreads */}
          <div className="space-y-12 lg:col-span-8">
            {HISTORY_MILESTONES.map((ch, idx) => {
              const isPaperSpread = idx % 2 === 1;
              return (
                <motion.article
                  key={ch.id}
                  id={`story-plate-${ch.id}`}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  onViewportEnter={() => setActiveId(ch.id)}
                  transition={{ duration: 0.5 }}
                  className={`group overflow-hidden rounded-2xl border p-6 sm:p-8 ${
                    isPaperSpread
                      ? 'halftone-dark border-[#C9BC9C] bg-[#E8DFC9] text-[#141210]'
                      : 'border-[#E8DFC9]/20 bg-[#12100e] text-[#E8DFC9]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-current/15 pb-4 font-mono text-[10px] uppercase tracking-[0.22em]">
                    <span className="font-semibold text-[#E31837]">{ch.eraTag}</span>
                    <span className="inline-flex items-center gap-1 opacity-75">
                      <MapPin className="h-3 w-3" />
                      {ch.location}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-6 md:grid-cols-12 md:items-center">
                    <div className="md:col-span-5">
                      <div className="overflow-hidden border border-current/25 bg-black">
                        <img
                          src={ch.image}
                          alt={ch.headline}
                          width={800}
                          height={500}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover grayscale contrast-125 sepia-[0.12] transition duration-700 group-hover:scale-105 group-hover:grayscale-0"
                        />
                      </div>
                      <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] opacity-65">
                        {ch.imageCredit}
                      </div>
                    </div>

                    <div className="md:col-span-7">
                      <div className="flex items-baseline gap-3">
                        <span className="font-display text-5xl leading-none text-[#E31837]">
                          {ch.chapterCode}
                        </span>
                        <span className="font-mono text-xs uppercase tracking-[0.2em] opacity-75">
                          {ch.year}
                        </span>
                      </div>
                      <h3 className="mt-2 font-editorial text-2xl font-bold leading-snug sm:text-3xl">
                        {ch.headline}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed opacity-90">{ch.summary}</p>
                    </div>
                  </div>

                  {ch.pullQuote && (
                    <blockquote className="mt-6 flex items-start gap-3 border-l-2 border-[#E31837] pl-4 font-editorial text-base italic opacity-85">
                      <Quote className="mt-1 h-4 w-4 shrink-0 text-[#E31837]" />
                      <span>{ch.pullQuote}</span>
                    </blockquote>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-current/15 pt-4">
                    <span className="border border-current/25 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em]">
                      {ch.verifiedFactBadge}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playSoftClick();
                        setReaderItem(ch);
                      }}
                      className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E31837] transition hover:underline"
                    >
                      READ FULL DOCUMENTARY NOTE →
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full Editorial Note Lightbox */}
      {readerItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-5 backdrop-blur-lg"
          onClick={() => setReaderItem(null)}
        >
          <div
            className="halftone-dark relative max-h-[88vh] w-full max-w-2xl overflow-y-auto border border-[#C9BC9C] bg-[#E8DFC9] p-6 text-[#141210] shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setReaderItem(null)}
              aria-label="Close documentary plate"
              className="absolute right-4 top-4 rounded-full border border-[#141210]/30 p-1.5 text-[#141210] hover:bg-[#141210] hover:text-[#E8DFC9]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#E31837]">
              {readerItem.eraTag}
            </div>
            <div className="mt-1 font-display text-5xl text-[#141210]">{readerItem.year}</div>
            <h3 className="mt-2 font-editorial text-2xl font-bold">{readerItem.headline}</h3>

            <div className="my-5 aspect-[16/9] w-full overflow-hidden border border-[#141210]/20 bg-black">
              <img
                src={readerItem.image}
                alt={readerItem.headline}
                className="h-full w-full object-cover"
              />
            </div>

            <p className="text-sm leading-relaxed text-[#141210]/90">{readerItem.summary}</p>
            <p className="mt-3 border-l-2 border-[#E31837] pl-3 font-editorial text-sm italic text-[#141210]/85">
              {readerItem.archivalDetail}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#141210]/15 pt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#141210]/70">
              <span>{readerItem.location}</span>
              <span>{readerItem.imageCredit}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
