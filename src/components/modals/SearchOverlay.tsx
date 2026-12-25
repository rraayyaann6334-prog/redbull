import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { PRODUCTS } from '../../data/products';
import { HISTORY_MILESTONES } from '../../data/history';
import { RedBullProduct } from '../../types/redbull';

interface SearchOverlayProps {
  onClose: () => void;
  onSelectProduct: (product: RedBullProduct) => void;
  onJumpToSection: (href: string) => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  onClose,
  onSelectProduct,
  onJumpToSection,
}) => {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { products: PRODUCTS.slice(0, 6), milestones: HISTORY_MILESTONES.slice(0, 3) };
    return {
      products: PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.flavour.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.ingredients.some((i) => i.toLowerCase().includes(q))
      ),
      milestones: HISTORY_MILESTONES.filter(
        (m) =>
          m.year.toLowerCase().includes(q) ||
          m.title.toLowerCase().includes(q) ||
          m.headline.toLowerCase().includes(q)
      ),
    };
  }, [query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#050505]/92 px-5 pt-24 backdrop-blur-2xl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-white/15 bg-[#111111] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <Search className="h-5 w-5 text-[#E31837]" />
          <input
            id="global-archive-search"
            name="searchQuery"
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search editions, flavours, caffeine, Stratos, 1987..."
            className="w-full bg-transparent text-base text-[#E8DFC9] placeholder-[#C8C8C8]/45 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-full border border-white/15 p-1.5 text-[#C8C8C8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 max-h-[60vh] space-y-6 overflow-y-auto pr-1">
          <div>
            <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8C8C8]/60">
              PRODUCTS ({results.products.length})
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {results.products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectProduct(p);
                  }}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#08080a] p-3 text-left transition hover:border-[#E31837]"
                >
                  <img
                    src={`/renders/${p.id}.png`}
                    alt={p.name}
                    width={40}
                    height={56}
                    className="h-14 w-10 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-lg uppercase text-[#E8DFC9]">
                      {p.shortName}
                    </div>
                    <div className="truncate font-mono text-[11px] text-[#C8C8C8]/70">
                      {p.flavour} · {p.nutrition.energyKcal}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#C8C8C8]/50" />
                </button>
              ))}
            </div>
          </div>

          {results.milestones.length > 0 && (
            <div>
              <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8C8C8]/60">
                HISTORICAL ARCHIVE ({results.milestones.length})
              </div>
              <div className="space-y-2">
                {results.milestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpToSection('#story');
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#08080a] px-4 py-3 text-left transition hover:border-[#E8DFC9]/40"
                  >
                    <div>
                      <span className="font-mono text-xs text-[#E31837]">{m.year}</span>
                      <span className="ml-3 text-sm font-medium text-[#E8DFC9]">{m.headline}</span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#C8C8C8]/50" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

