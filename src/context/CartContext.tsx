import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PRODUCTS } from '../data/products';
import { RedBullProduct } from '../types/redbull';
import { calculateCartTotals } from '../utils/currency';

export interface CartItem {
  productId: string;
  sizeLabel: string;
  unitPrice: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addToCart: (product: RedBullProduct, sizeLabel?: string, qty?: number) => void;
  updateQuantity: (productId: string, sizeLabel: string, delta: number) => void;
  removeItem: (productId: string, sizeLabel: string) => void;
  clearCart: () => void;
  totalCount: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  freeShippingRemaining: number;
  lastAddedLabel: string | null;
}

const STORAGE_KEY = 'redbull_legacy_cart_inr_v2';

function resolveUnitPriceInr(productId: string, sizeLabel: string): number {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return 125;
  const opt = product.sizeOptions.find((s) => s.label === sizeLabel) || product.sizeOptions[0];
  return opt ? opt.priceInr : 125;
}

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (i): i is CartItem =>
            i &&
            typeof i.productId === 'string' &&
            typeof i.sizeLabel === 'string' &&
            typeof i.quantity === 'number' &&
            PRODUCTS.some((p) => p.id === i.productId)
        )
        .map((i) => ({
          ...i,
          unitPrice: resolveUnitPriceInr(i.productId, i.sizeLabel),
          quantity: Math.max(1, Math.min(99, Math.round(i.quantity))),
        }));
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastAddedLabel, setLastAddedLabel] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted modes
    }
  }, [items]);

  const addToCart = useCallback((product: RedBullProduct, sizeLabel?: string, qty = 1) => {
    const chosenSize = sizeLabel || product.defaultSize;
    const sizeMeta =
      product.sizeOptions.find((s) => s.label === chosenSize) || product.sizeOptions[0];
    const unitPrice = sizeMeta ? sizeMeta.priceInr : 125;

    setItems((prev) => {
      const existing = prev.find(
        (i) => i.productId === product.id && i.sizeLabel === chosenSize
      );
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id && i.sizeLabel === chosenSize
            ? { ...i, unitPrice, quantity: Math.min(99, i.quantity + qty) }
            : i
        );
      }
      return [...prev, { productId: product.id, sizeLabel: chosenSize, unitPrice, quantity: qty }];
    });

    setLastAddedLabel(`${product.shortName} · ${chosenSize}`);
    window.setTimeout(() => setLastAddedLabel(null), 2400);
  }, []);

  const updateQuantity = useCallback((productId: string, sizeLabel: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.sizeLabel === sizeLabel
            ? {
                ...item,
                unitPrice: resolveUnitPriceInr(productId, sizeLabel),
                quantity: item.quantity + delta,
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((productId: string, sizeLabel: string) => {
    setItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.sizeLabel === sizeLabel))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const summary = useMemo(() => {
    const validItems = items.filter((item) => PRODUCTS.some((p) => p.id === item.productId));
    return calculateCartTotals(validItems);
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        totalCount: summary.totalCount,
        subtotal: summary.subtotal,
        discountAmount: summary.discountAmount,
        shippingFee: summary.shippingFee,
        total: summary.total,
        freeShippingRemaining: summary.freeShippingRemaining,
        lastAddedLabel,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
