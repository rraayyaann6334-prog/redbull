import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Globe, Info, Search, ShoppingBag } from 'lucide-react';
import { PRODUCTS, REGIONS } from '../../data/products';
import { ProductCategory, RedBullProduct, RegionCode } from '../../types/redbull';
import { useCart } from '../../context/CartContext';
import { formatInr } from '../../utils/currency';

interface CatalogueSectionProps {
  region: RegionCode;
  onChangeRegion: (r: RegionCode) => void;
  selectedCategory: 'ALL' | ProductCategory;
  onSelectCategory: (cat: 'ALL' | ProductCategory) => void;
  onSelectProduct: (product: RedBullProduct) => void;
}

const CATEGORIES: ('ALL' | ProductCategory)[] = [
  'ALL',
  'Core Energy',
  'Sugarfree & Zero',
  'Red Bull Editions',
  'Seasonal Editions',
  'Organics',
];

export const CatalogueSection: React.FC<CatalogueSectionProps> = ({
  region,
  onChangeRegion,
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
}) => {
  const { addToCart } = useCart();
  const [showUnavailable, setShowUnavailable] = useState(true);
  const [flavourFilter, setFlavourFilter] = useState('');

  const activeRegionMeta = REGIONS.find((r) => r.code === region) || REGIONS[0];

  const filteredProducts = useMemo(() => {
    const q = flavourFilter.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const matchesRegion = showUnavailable || p.regions[region].available;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.flavour.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q);
      return matchesCat && matchesRegion && matchesQuery;
    });
  }, [selectedCategory, showUnavailable, region, flavourFilter]);

  return (
    <section
      id="products"
      className="relative overflow-hidden border-t border-white/10 bg-[#050505] py-24 sm:py-32"
    >
      <div className="pointer-events-none absolute -top-48 left-1/2 h-[420px] w-[960px] -translate-x-1/2 rounded-full bg-[#064DFF]/10 blur-[140px]" />

      <div className="relative mx-auto max-w-7xl px-6 sm:px-10">
        {/* Section Header + Breadcrumb */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#C8C8C8]/60">
              HOME / PRODUCTS / {selectedCategory.toUpperCase()}
            </div>
            <h2 className="mt-3 font-display text-5xl uppercase leading-[0.9] tracking-tight text-[#E8DFC9] sm:text-7xl">
              THE FULL <span className="text-[#C8C8C8]/40">COLLECTION</span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-[#C8C8C8]/80">
            Explore all 12 authentic Red Bull product editions — rendered directly from real product references across Core, Sugarfree & Zero, Editions, and Organics.
          </p>
        </div>

        {/* Region Awareness & Inline Flavour Search Bar */}
        <div className="mt-10 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#111111]/85 p-4 backdrop-blur-md lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8C8C8]/70">
              <Globe className="h-3.5 w-3.5 text-[#064DFF]" />
              MARKET:
            </span>
            {REGIONS.map((r) => (
              <button
                key={r.code}
                type="button"
                onClick={() => onChangeRegion(r.code)}
                className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] transition ${
                  region === r.code
                    ? 'bg-[#E31837] text-white shadow-[0_0_20px_rgba(227,24,55,0.4)]'
                    : 'border border-white/10 bg-black/40 text-[#C8C8C8] hover:border-white/30'
                }`}
              >
                {r.shortLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#C8C8C8]/50" />
              <input
                id="catalogue-flavour-filter"
                name="flavourFilter"
                type="text"
                value={flavourFilter}
                onChange={(e) => setFlavourFilter(e.target.value)}
                placeholder="Filter flavour..."
                aria-label="Filter collection by flavour"
                className="w-44 rounded-full border border-white/15 bg-black/50 py-1.5 pl-8 pr-3 font-mono text-[11px] text-[#E8DFC9] placeholder-[#C8C8C8]/45 focus:border-[#E31837] focus:outline-none sm:w-52"
              />
            </div>

            <label
              htmlFor="show-regional-archive"
              className="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#E8DFC9]"
            >
              <input
                id="show-regional-archive"
                name="showRegionalArchive"
                type="checkbox"
                checked={showUnavailable}
                onChange={(e) => setShowUnavailable(e.target.checked)}
                className="accent-[#E31837]"
              />
              Show regional archive
            </label>
          </div>
        </div>

        <p className="mt-2.5 font-mono text-[11px] text-[#C8C8C8]/65">
          {activeRegionMeta.marketNote}
        </p>

        {/* Category Filter Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition ${
                  active
                    ? 'border-[#E8DFC9] bg-[#E8DFC9] font-semibold text-[#050505]'
                    : 'border-white/15 bg-[#111111]/60 text-[#C8C8C8]/80 hover:border-white/40 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Hover-Reactive Collection Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-white/10 bg-[#111111]/60 p-10 text-center">
            <p className="font-display text-2xl uppercase text-[#E8DFC9]">
              NO MATCHING PRODUCTS FOUND
            </p>
            <p className="mt-2 font-mono text-xs text-[#C8C8C8]/70">
              Try clearing your flavour filter or enabling regional archive items.
            </p>
            <button
              type="button"
              onClick={() => {
                setFlavourFilter('');
                onSelectCategory('ALL');
                setShowUnavailable(true);
              }}
              className="mt-5 rounded-full bg-[#E31837] px-5 py-2 font-mono text-xs uppercase tracking-[0.16em] text-white"
            >
              RESET FILTERS
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const regInfo = product.regions[region];
              const isAvailable = regInfo.available;
              const thumbUrl = `/renders/${product.id}.png`;
              const basePrice = product.sizeOptions[0]?.priceInr ?? 125;

              return (
                <motion.article
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.45 }}
                  onClick={() => onSelectProduct(product)}
                  className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all duration-300 ${
                    isAvailable
                      ? 'border-white/10 bg-[#111111]/85 hover:border-white/35'
                      : 'border-white/5 bg-[#0c0c0e]/70 opacity-75 hover:opacity-100'
                  }`}
                >
                  {/* Soft Radial Studio Aura Behind Product on Hover */}
                  <div
                    className="pointer-events-none absolute left-1/2 top-24 h-48 w-48 -translate-x-1/2 rounded-full opacity-0 blur-2xl transition-all duration-500 group-hover:scale-110 group-hover:opacity-45"
                    style={{
                      background: `radial-gradient(circle, ${product.glowColor}cc 0%, ${product.secondaryGlow}55 55%, transparent 75%)`,
                    }}
                  />
                  <div
                    className="pointer-events-none absolute -right-14 -top-14 h-36 w-36 rounded-full opacity-20 blur-3xl transition duration-500 group-hover:opacity-55"
                    style={{ backgroundColor: product.glowColor }}
                  />

                  {/* Top Meta Header */}
                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8C8C8]/70">
                        {product.category}
                      </span>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {isAvailable ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            {region === 'GLOBAL' ? 'Verified' : `In ${region}`}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                            <Info className="h-3 w-3" />
                            Regional Only
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="rounded-md border border-white/10 bg-black/50 px-2 py-1 font-mono text-[10px] text-[#E8DFC9]">
                      {formatInr(basePrice)}
                    </span>
                  </div>

                  {/* Studio Cylindrical Product Image */}
                  <div className="relative z-10 my-4 flex h-56 items-center justify-center">
                    <img
                      src={thumbUrl}
                      alt={`${product.name} ${product.flavour}`}
                      width={140}
                      height={224}
                      loading="lazy"
                      className="h-56 w-[140px] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)] transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-105 group-hover:-rotate-3"
                    />
                  </div>

                  {/* Footer Info + Quick Add */}
                  <div className="relative z-10 border-t border-white/10 pt-4">
                    <h3 className="font-display text-2xl uppercase leading-none tracking-tight text-[#E8DFC9]">
                      {product.shortName}
                    </h3>
                    <p className="mt-1 font-editorial text-sm italic text-[#C8C8C8]/85">
                      {product.flavour}
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs text-[#C8C8C8]/65">{regInfo.note}</p>

                    <div className="mt-4 flex items-center justify-between gap-2 font-mono text-[11px] text-[#C8C8C8]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(product, product.defaultSize, 1);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-3 py-1 text-[10px] uppercase tracking-[0.14em] text-[#E8DFC9] transition hover:border-[#E31837] hover:bg-[#E31837] hover:text-white"
                      >
                        <ShoppingBag className="h-3 w-3" />
                        + BAG
                      </button>

                      <span className="inline-flex items-center gap-1 text-[#E8DFC9] transition group-hover:text-[#E31837]">
                        3D STUDIO
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        <div className="mt-20 select-none overflow-hidden border-t border-white/10 pt-8 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-[#C8C8C8]/50">
            FUSCHL AM SEE · ENGINEERED FOR VITALITY
          </p>
          <div className="mt-2 font-display text-[13vw] leading-[0.82] tracking-tighter text-[#111111] [-webkit-text-stroke:1px_rgba(232,223,201,0.16)]">
            RED BULL ARCHIVE
          </div>
        </div>
      </div>
    </section>
  );
};
