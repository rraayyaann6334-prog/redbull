import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, ArrowUpRight } from 'lucide-react';
import { BRAND_FAQS } from '../../data/experiences';

interface AboutFooterSectionProps {
  onJumpToSection: (href: string) => void;
}

export const AboutFooterSection: React.FC<AboutFooterSectionProps> = ({
  onJumpToSection,
}) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <footer
      id="about"
      className="relative overflow-hidden border-t border-white/10 bg-[#050505] pt-24 pb-12"
    >
      {/* Subtle Video-1 Dark Radiant Ambient Backdrop */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-80 w-[720px] -translate-x-1/2 rounded-full bg-[#E31837]/15 blur-[150px]" />

      <div className="relative mx-auto max-w-5xl px-6 sm:px-10">
        {/* FAQ / Essential Brand Facts Accordion */}
        <div className="text-center">
          <span className="font-mono text-xs uppercase tracking-[0.28em] text-[#E31837]">
            ABOUT & ESSENTIAL FACTS
          </span>
          <h2 className="mt-3 font-display text-4xl uppercase tracking-tight text-[#E8DFC9] sm:text-6xl">
            FREQUENTLY ASKED
          </h2>
        </div>

        <div className="mt-10 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#0b0b0e]/90 backdrop-blur-md">
          {BRAND_FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={faq.q} className="px-6 py-4 sm:px-8">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-2 text-left"
                >
                  <span className="text-sm font-medium text-[#E8DFC9] sm:text-base">{faq.q}</span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#E8DFC9]">
                    {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-3 pt-1 text-sm leading-relaxed text-[#C8C8C8]/80">{faq.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Video-1 Finale Banner + Miniature Floating Original Can Silhouette */}
        <div className="mt-20 flex flex-col items-center text-center">
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-[#C8C8C8]/70">
            VITALIZES BODY AND MIND.®
          </span>
          <h3 className="mt-3 font-display text-5xl uppercase tracking-tight text-[#E8DFC9] sm:text-7xl">
            EXPERIENCE THE LEGACY
          </h3>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onJumpToSection('#home')}
              className="inline-flex items-center gap-2 rounded-full bg-[#E31837] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_0_30px_rgba(227,24,55,0.45)] transition hover:bg-[#ff2244]"
            >
              REPLAY 3D FILM <ArrowUpRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onJumpToSection('#products')}
              className="rounded-full border border-white/20 px-6 py-3 font-mono text-xs uppercase tracking-[0.18em] text-[#E8DFC9] transition hover:border-white/50"
            >
              BROWSE ALL EDITIONS
            </button>
          </div>
        </div>

        {/* Monumental Display Wordmark */}
        <div className="mt-16 select-none overflow-hidden text-center">
          <div className="font-display text-[17vw] leading-[0.82] tracking-tighter text-[#E8DFC9]/10">
            RED BULL
          </div>
        </div>

        {/* Credits & Legal */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-[#C8C8C8]/55 md:flex-row md:text-left">
          <span>UNOFFICIAL INDEPENDENT FRONTEND PORTFOLIO CONCEPT · NOT AFFILIATED WITH RED BULL GMBH</span>
          <span>
            ARCHIVAL PHOTO CREDITS: WIKIMEDIA COMMONS (CC0 / CC BY-SA 3.0 & 4.0) & EDITORIAL PLATES
          </span>
        </div>
      </div>
    </footer>
  );
};

