import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { REGIONS } from '../../data/products';
import { ProductCategory, RegionCode } from '../../types/redbull';
import { useCart } from '../../context/CartContext';

interface NavbarProps {
  activeNav: string;
  scrolled: boolean;
  region: RegionCode;
  onChangeRegion: (r: RegionCode) => void;
  onSelectCategoryJump: (cat: 'ALL' | ProductCategory) => void;
  onNavigate: (target: string) => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS = [
  { id: 'home', label: 'HOME', href: '#home' },
  { id: 'products', label: 'PRODUCTS', href: '#products' },
  { id: 'racing', label: 'F1 RACING', href: '#racing' },
  { id: 'story', label: 'OUR STORY', href: '#story' },
  { id: 'experiences', label: 'EXPERIENCES', href: '#experiences' },
  { id: 'about', label: 'ABOUT', href: '#about' },
];

const QUICK_CATEGORIES: ('ALL' | ProductCategory)[] = [
  'ALL',
  'Core Energy',
  'Sugarfree & Zero',
  'Red Bull Editions',
  'Seasonal Editions',
  'Organics',
];

export const Navbar: React.FC<NavbarProps> = ({
  activeNav,
  scrolled,
  region,
  onSelectCategoryJump,
  onNavigate,
  onOpenSearch,
}) => {
  const { totalCount, setDrawerOpen: setCartOpen } = useCart();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);

  const currentRegionObj = REGIONS.find((r) => r.code === region) || REGIONS[0];

  return (
    <>
      <header
        className={`fixed left-0 right-0 top-0 z-40 transition-all duration-500 ${
          scrolled
            ? 'border-b border-white/10 bg-[#050505]/82 py-3 backdrop-blur-xl'
            : 'bg-gradient-to-b from-[#050505]/85 to-transparent py-5'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-10">
          {/* Red Bull Heritage Brand Emblem */}
          <button
            type="button"
            onClick={() => onNavigate('#home')}
            className="group flex items-center gap-3 text-left"
          >
            <svg viewBox="0 0 48 28" className="h-7 w-12" aria-hidden="true">
              <circle cx="24" cy="14" r="10.5" fill="#FACC15" />
              <path
                d="M6 16 L13 11 L19 12 L22 14 L18 17 L20 22 L17 22 L15 17 L11 17 L8 22 L6 21 Z"
                fill="#E31837"
              />
              <path
                d="M42 16 L35 11 L29 12 L26 14 L30 17 L28 22 L31 22 L33 17 L37 17 L40 22 L42 21 Z"
                fill="#E31837"
              />
            </svg>
            <div>
              <div className="font-display text-xl leading-none tracking-wider text-[#E8DFC9] transition group-hover:text-white">
                RED BULL
              </div>
              <div className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#C8C8C8]/70">
                THE IMMERSIVE EXPERIENCE
              </div>
            </div>
          </button>

          {/* Desktop Navigation + Product Category Dropdown */}
          <nav className="hidden items-center gap-5 xl:gap-6 lg:flex" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              if (item.id === 'products') {
                return (
                  <div
                    key={item.id}
                    className="relative"
                    onMouseEnter={() => setCatsOpen(true)}
                    onMouseLeave={() => setCatsOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(item.href)}
                      className={`relative inline-flex items-center gap-1 whitespace-nowrap py-1 font-mono text-[11px] uppercase tracking-[0.18em] transition ${
                        isActive ? 'text-[#E8DFC9]' : 'text-[#C8C8C8]/65 hover:text-[#E8DFC9]'
                      }`}
                    >
                      {item.label}
                      <ChevronDown className="h-3 w-3 opacity-60" />
                      {isActive && (
                        <motion.span
                          layoutId="nav-active-bar"
                          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E31837] shadow-[0_0_8px_#E31837]"
                        />
                      )}
                    </button>

                    <AnimatePresence>
                      {catsOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          className="absolute left-0 top-full mt-2 w-56 rounded-xl border border-white/15 bg-[#0b0b0d]/95 p-2 shadow-2xl backdrop-blur-xl"
                        >
                          {QUICK_CATEGORIES.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setCatsOpen(false);
                                onSelectCategoryJump(cat);
                                onNavigate('#products');
                              }}
                              className="block w-full rounded-lg px-3 py-2 text-left font-mono text-[11px] uppercase tracking-[0.14em] text-[#C8C8C8] transition hover:bg-white/10 hover:text-white"
                            >
                              {cat === 'ALL' ? 'All Products' : cat}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.href)}
                  className={`relative whitespace-nowrap py-1 font-mono text-[11px] uppercase tracking-[0.18em] transition ${
                    isActive ? 'text-[#E8DFC9]' : 'text-[#C8C8C8]/65 hover:text-[#E8DFC9]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-bar"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E31837] shadow-[0_0_8px_#E31837]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Search + Cart + Menu */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search products and story"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#111111]/80 text-[#E8DFC9] transition hover:border-[#E31837] hover:text-white"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping bag"
              className="relative flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#111111]/80 px-3 text-[#E8DFC9] transition hover:border-[#E31837] hover:text-white"
            >
              <ShoppingBag className="h-4 w-4" />
              {totalCount > 0 && (
                <span className="flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#E31837] px-1 font-mono text-[10px] font-bold text-white">
                  {totalCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 items-center gap-2 rounded-full border border-white/15 bg-[#111111]/80 px-3 text-[#E8DFC9] transition hover:border-white/40"
            >
              <Menu className="h-4 w-4" />
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] sm:inline">
                MENU
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen Editorial Index Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#050505]/95 p-6 backdrop-blur-2xl sm:p-12"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.28em] text-[#E31837]">
                RED BULL · INDEX
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-[#E8DFC9] hover:border-white"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="my-auto flex flex-col gap-3 sm:gap-5">
              {NAV_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onNavigate(item.href);
                  }}
                  className="group flex items-baseline gap-5 text-left"
                >
                  <span className="font-mono text-xs text-[#E31837]">0{idx + 1}</span>
                  <span className="font-display text-5xl uppercase tracking-tight text-[#E8DFC9] transition group-hover:translate-x-3 group-hover:text-[#E31837] sm:text-7xl">
                    {item.label}
                  </span>
                </button>
              ))}
            </nav>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 font-mono text-xs text-[#C8C8C8]/70">
              <span>FUSCHL AM SEE · SALZBURG · SINCE 1987</span>
              <span>ACTIVE REGION: {currentRegionObj.label.toUpperCase()}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
