import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { PRODUCTS } from '../../data/products';
import { RegionCode } from '../../types/redbull';
import { CURRENCY_CONFIG, formatInr } from '../../utils/currency';

interface CartDrawerProps {
  region: RegionCode;
  onBrowseCollection: () => void;
}

type DrawerStep = 'bag' | 'checkout' | 'confirmed';

export const CartDrawer: React.FC<CartDrawerProps> = ({ region, onBrowseCollection }) => {
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    clearCart,
    totalCount,
    subtotal,
    discountAmount,
    shippingFee,
    total,
    freeShippingRemaining,
  } = useCart();

  const [step, setStep] = useState<DrawerStep>('bag');
  const [customerName, setCustomerName] = useState('');
  const [cityPin, setCityPin] = useState('');
  const [orderSnapshot, setOrderSnapshot] = useState<{
    orderId: string;
    total: number;
    count: number;
    discount: number;
  } | null>(null);

  useEffect(() => {
    if (!drawerOpen) {
      setStep('bag');
    }
  }, [drawerOpen]);

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const orderId = `RB-IN-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderSnapshot({
      orderId,
      total,
      count: totalCount,
      discount: discountAmount,
    });
    clearCart();
    setStep('confirmed');
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#08080a] text-[#E8DFC9] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            aria-label="Shopping cart"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div className="flex items-center gap-3">
                <ShoppingBag className="h-5 w-5 text-[#E31837]" />
                <div>
                  <h2 className="font-display text-2xl uppercase leading-none tracking-tight">
                    {step === 'checkout'
                      ? 'ORDER SUMMARY'
                      : step === 'confirmed'
                      ? 'ORDER RECORDED'
                      : 'YOUR SELECTION'}
                  </h2>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8C8C8]/65">
                    {step === 'confirmed'
                      ? `INR BILLING · ${region}`
                      : `${totalCount} ${totalCount === 1 ? 'ITEM' : 'ITEMS'} · INR (₹) · ${region}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {items.length > 0 && step === 'bag' && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="rounded-full border border-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8C8C8]/75 transition hover:border-white/35 hover:text-white"
                  >
                    CLEAR
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close cart drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#C8C8C8] transition hover:border-white hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {step === 'confirmed' && orderSnapshot ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15">
                    <CheckCircle2 className="h-8 w-8 text-emerald-300" />
                  </div>
                  <div className="mt-4 font-mono text-[11px] uppercase tracking-[0.22em] text-emerald-300">
                    {orderSnapshot.orderId}
                  </div>
                  <h3 className="mt-2 font-display text-3xl uppercase tracking-tight text-[#E8DFC9]">
                    ORDER SUMMARY CONFIRMED
                  </h3>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#C8C8C8]/75">
                    Showcase receipt for {orderSnapshot.count}{' '}
                    {orderSnapshot.count === 1 ? 'unit' : 'units'} totaling{' '}
                    <span className="font-semibold text-[#E8DFC9]">
                      {formatInr(orderSnapshot.total)}
                    </span>
                    {orderSnapshot.discount > 0
                      ? ` (saved ${formatInr(orderSnapshot.discount)} with 4+ pack discount).`
                      : '.'}{' '}
                    No live payment was processed.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('bag');
                      setDrawerOpen(false);
                    }}
                    className="mt-6 rounded-full bg-[#E31837] px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#ff2244]"
                  >
                    CONTINUE EXPLORING
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-[#111111]">
                    <ShoppingBag className="h-7 w-7 text-[#C8C8C8]/45" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl uppercase tracking-tight text-[#E8DFC9]">
                    YOUR BAG IS EMPTY
                  </h3>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#C8C8C8]/70">
                    Select any flavor from the 3D Collection Stage or Product Catalogue to build your personalized Red Bull lineup in INR (₹).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onBrowseCollection();
                    }}
                    className="mt-6 rounded-full bg-[#E31837] px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#ff2244]"
                  >
                    EXPLORE COLLECTION
                  </button>
                </div>
              ) : step === 'checkout' ? (
                <form id="inr-checkout-form" onSubmit={handleConfirmOrder} className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setStep('bag')}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#C8C8C8] hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    BACK TO BAG
                  </button>

                  <div className="rounded-xl border border-white/10 bg-[#111111]/85 p-4">
                    <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8C8C8]/65">
                      ITEMIZED BREAKDOWN ({totalCount} ITEMS)
                    </div>
                    <div className="divide-y divide-white/10 font-mono text-xs">
                      {items.map((item) => {
                        const p = PRODUCTS.find((prod) => prod.id === item.productId);
                        if (!p) return null;
                        return (
                          <div
                            key={`${item.productId}-${item.sizeLabel}`}
                            className="flex items-center justify-between gap-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[#E8DFC9]">
                                {p.shortName} × {item.quantity}
                              </div>
                              <div className="text-[10px] text-[#C8C8C8]/60">
                                {item.sizeLabel} · {formatInr(item.unitPrice)} each
                              </div>
                            </div>
                            <span className="shrink-0 font-semibold text-[#E8DFC9]">
                              {formatInr(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-white/10 bg-[#111111]/75 p-4">
                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8C8C8]/65">
                      DELIVERY DETAILS (INDIA SHOWCASE)
                    </div>
                    <div>
                      <label
                        htmlFor="checkout-name"
                        className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8C8C8]/75"
                      >
                        Recipient Name
                      </label>
                      <input
                        id="checkout-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Aarav Sharma"
                        className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-xs text-[#E8DFC9] placeholder-[#C8C8C8]/40 focus:border-[#E31837] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="checkout-pin"
                        className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8C8C8]/75"
                      >
                        City & PIN Code
                      </label>
                      <input
                        id="checkout-pin"
                        type="text"
                        required
                        value={cityPin}
                        onChange={(e) => setCityPin(e.target.value)}
                        placeholder="e.g. Mumbai · 400001"
                        className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-xs text-[#E8DFC9] placeholder-[#C8C8C8]/40 focus:border-[#E31837] focus:outline-none"
                      />
                    </div>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  {/* Multi-Buy & Free Delivery Status Banner */}
                  <div className="rounded-xl border border-white/10 bg-[#111111] px-4 py-3 font-mono text-[11px]">
                    {totalCount < CURRENCY_CONFIG.bulkDiscountMinQty ? (
                      <div className="text-[#C8C8C8]/85">
                        Add{' '}
                        <span className="font-semibold text-[#E8DFC9]">
                          {CURRENCY_CONFIG.bulkDiscountMinQty - totalCount} more
                        </span>{' '}
                        {CURRENCY_CONFIG.bulkDiscountMinQty - totalCount === 1 ? 'item' : 'items'} to unlock{' '}
                        <span className="text-emerald-300">10% Multi-Pack Savings</span>.
                      </div>
                    ) : (
                      <div className="text-emerald-300">
                        10% Multi-Pack Savings applied (-{formatInr(discountAmount)}).
                      </div>
                    )}
                    <div className="mt-1 text-[10px] text-[#C8C8C8]/65">
                      {freeShippingRemaining > 0
                        ? `Add ${formatInr(freeShippingRemaining)} more for complimentary India delivery.`
                        : 'Unlocked complimentary shipping on orders above ₹999.00.'}
                    </div>
                  </div>

                  {items.map((item) => {
                    const product = PRODUCTS.find((p) => p.id === item.productId);
                    if (!product) return null;
                    const regional = product.regions[region];
                    return (
                      <div
                        key={`${item.productId}-${item.sizeLabel}`}
                        className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#111111]/85 p-3.5"
                      >
                        <img
                          src={`/renders/${product.id}.png`}
                          alt={product.name}
                          width={50}
                          height={80}
                          className="h-20 w-[50px] shrink-0 object-contain"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="truncate font-display text-lg uppercase leading-none text-[#E8DFC9]">
                                {product.shortName}
                              </h4>
                              <p className="mt-1 font-editorial text-xs italic text-[#C8C8C8]/80">
                                {product.flavour}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.productId, item.sizeLabel)}
                              aria-label={`Remove ${product.shortName}`}
                              className="text-[#C8C8C8]/45 transition hover:text-[#E31837]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[10px]">
                            <span className="rounded bg-white/10 px-2 py-0.5 text-[#E8DFC9]">
                              {item.sizeLabel} · {formatInr(item.unitPrice)}
                            </span>
                            <span
                              className={
                                regional.available ? 'text-emerald-300' : 'text-amber-300'
                              }
                            >
                              {regional.available ? `Available (${region})` : 'Regional Variant'}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-2 py-0.5">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => updateQuantity(item.productId, item.sizeLabel, -1)}
                                className="p-1 text-[#C8C8C8] hover:text-white"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[1.25rem] text-center font-mono text-xs text-[#E8DFC9]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => updateQuantity(item.productId, item.sizeLabel, 1)}
                                className="p-1 text-[#C8C8C8] hover:text-white"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="font-mono text-sm font-semibold text-[#E8DFC9]">
                              {formatInr(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Summary */}
            {items.length > 0 && step !== 'confirmed' && (
              <div className="border-t border-white/10 bg-[#0b0b0e] px-6 py-5">
                <div className="space-y-1.5 font-mono text-xs">
                  <div className="flex justify-between text-[#C8C8C8]/75">
                    <span>SUBTOTAL</span>
                    <span className="text-[#E8DFC9]">{formatInr(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>MULTI-BUY SAVINGS (10%)</span>
                      <span>-{formatInr(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#C8C8C8]/75">
                    <span>SHIPPING (INDIA)</span>
                    <span className={shippingFee === 0 ? 'text-emerald-300' : 'text-[#E8DFC9]'}>
                      {shippingFee === 0 ? 'FREE' : formatInr(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-semibold text-[#E8DFC9]">
                    <span>TOTAL (INCL. TAXES)</span>
                    <span className="text-base">{formatInr(total)}</span>
                  </div>
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#064DFF]/35 bg-[#064DFF]/10 p-2.5 text-[11px] leading-relaxed text-[#C8C8C8]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    INR order summary preview. All MRP values calculated in Indian Rupees (₹); no payment credentials collected.
                  </span>
                </div>

                {step === 'bag' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="mt-4 w-full rounded-full bg-[#E31837] py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_8px_24px_rgba(227,24,55,0.4)] transition hover:bg-[#ff2244]"
                  >
                    PROCEED TO ORDER SUMMARY · {formatInr(total)}
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="inr-checkout-form"
                    className="mt-4 w-full rounded-full bg-[#E31837] py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_8px_24px_rgba(227,24,55,0.4)] transition hover:bg-[#ff2244]"
                  >
                    CONFIRM SHOWCASE ORDER · {formatInr(total)}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
