import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, DeliveryMethod, Product, ProductVariant } from '../types';

const BAG_STORAGE_KEY = 'pupmatch_nz_bag_v1';
const BAG_PREFS_STORAGE_KEY = 'pupmatch_nz_bag_prefs_v1';
export const FREE_COURIER_THRESHOLD_NZD = 120;
export const STANDARD_COURIER_FEE_NZD = 9.5;
export const SHELTER_MEAL_PACK_NZD = 25;

interface BagPreferences {
  promoCode: string;
  shelterMealDonation: boolean;
  deliveryMethod: DeliveryMethod;
}

const DEFAULT_PREFS: BagPreferences = {
  promoCode: '',
  shelterMealDonation: false,
  deliveryMethod: 'nz_courier',
};

interface CartContextValue {
  items: CartItem[];
  bagCount: number;
  bagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  promoCode: string;
  appliedPromo: string;
  shelterMealDonation: boolean;
  deliveryMethod: DeliveryMethod;
  setPromoCode: (code: string) => void;
  setShelterMealDonation: (enabled: boolean) => void;
  setDeliveryMethod: (method: DeliveryMethod) => void;
  addToBag: (product: Product, variant: ProductVariant, quantity: number) => void;
  updateQty: (productId: string, variantId: string, delta: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  clearBag: () => void;
  getItemQtyInBag: (productId: string, variantId: string) => number;
  getVariantStock: (productId: string, variantId: string) => number | null;
  subtotalNzd: number;
  discountNzd: number;
  netSubtotalNzd: number;
  shippingNzd: number;
  donationNzd: number;
  totalNzd: number;
  freeShippingRemainingNzd: number;
  freeShippingProgressPct: number;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item) &&
        typeof item.productId === 'string' &&
        typeof item.variantId === 'string' &&
        typeof item.name === 'string' &&
        typeof item.variantLabel === 'string' &&
        typeof item.priceNzd === 'number' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

function loadInitialPrefs(): BagPreferences {
  try {
    const raw = localStorage.getItem(BAG_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<BagPreferences>;
    return {
      promoCode: typeof parsed.promoCode === 'string' ? parsed.promoCode : '',
      shelterMealDonation: Boolean(parsed.shelterMealDonation),
      deliveryMethod:
        parsed.deliveryMethod === 'pukekohe_pickup' ? 'pukekohe_pickup' : 'nz_courier',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface CartProviderProps {
  products: Product[];
  onToast: (msg: string) => void;
  children: React.ReactNode;
}

export const CartProvider: React.FC<CartProviderProps> = ({ products, onToast, children }) => {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [prefs, setPrefs] = useState<BagPreferences>(loadInitialPrefs);
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const getVariantStock = useCallback(
    (productId: string, variantId: string): number | null => {
      const product = products.find((p) => p.id === productId);
      const variant = product?.variants.find((v) => v.id === variantId);
      return variant ? variant.stock : null;
    },
    [products]
  );

  const getItemQtyInBag = useCallback(
    (productId: string, variantId: string): number => {
      const found = items.find((i) => i.productId === productId && i.variantId === variantId);
      return found ? found.quantity : 0;
    },
    [items]
  );

  const openBag = useCallback(() => setBagOpen(true), []);
  const closeBag = useCallback(() => setBagOpen(false), []);

  const setPromoCode = useCallback((promoCode: string) => {
    setPrefs((prev) => ({ ...prev, promoCode }));
  }, []);

  const setShelterMealDonation = useCallback((shelterMealDonation: boolean) => {
    setPrefs((prev) => ({ ...prev, shelterMealDonation }));
  }, []);

  const setDeliveryMethod = useCallback((deliveryMethod: DeliveryMethod) => {
    setPrefs((prev) => ({ ...prev, deliveryMethod }));
  }, []);

  const addToBag = useCallback(
    (product: Product, variant: ProductVariant, quantity: number) => {
      if (variant.stock <= 0) {
        onToast(`${product.name} (${variant.label}) is out of stock.`);
        return;
      }

      const safeQty = Math.max(1, Math.min(variant.stock, Math.floor(quantity)));
      let cappedNotice = false;

      setItems((prev) => {
        const existing = prev.find(
          (i) => i.productId === product.id && i.variantId === variant.id
        );
        if (existing) {
          const nextQty = Math.min(variant.stock, existing.quantity + safeQty);
          if (existing.quantity + safeQty > variant.stock) {
            cappedNotice = true;
          }
          return prev.map((i) =>
            i.productId === product.id && i.variantId === variant.id
              ? { ...i, quantity: nextQty, priceNzd: variant.priceNzd }
              : i
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            variantId: variant.id,
            name: product.name,
            variantLabel: variant.label,
            priceNzd: variant.priceNzd,
            quantity: safeQty,
            imageUrl: product.imageUrl,
          },
        ];
      });

      onToast(
        cappedNotice
          ? `Updated ${product.name} to max available stock (${variant.stock}).`
          : `Added ${product.name} to bag.`
      );
      setBagOpen(true);
    },
    [onToast]
  );

  const updateQty = useCallback(
    (productId: string, variantId: string, delta: number) => {
      const liveStock = getVariantStock(productId, variantId);
      setItems((prev) =>
        prev
          .map((item) => {
            if (item.productId !== productId || item.variantId !== variantId) return item;
            const target = item.quantity + delta;
            const clamped = liveStock !== null ? Math.min(liveStock, target) : target;
            return { ...item, quantity: clamped };
          })
          .filter((item) => item.quantity > 0)
      );
    },
    [getVariantStock]
  );

  const removeItem = useCallback((productId: string, variantId: string) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantId === variantId))
    );
  }, []);

  const clearBag = useCallback(() => {
    setItems([]);
    setPrefs((prev) => ({
      ...prev,
      promoCode: '',
      shelterMealDonation: false,
    }));
  }, []);

  const totals = useMemo(() => {
    const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotalNzd = items.reduce((sum, it) => sum + it.priceNzd * it.quantity, 0);
    const appliedPromo = prefs.promoCode.trim().toUpperCase();
    const discountNzd = appliedPromo === 'PUPMATCH10' ? Math.round(subtotalNzd * 0.1) : 0;
    const netSubtotalNzd = Math.max(0, subtotalNzd - discountNzd);
    const shippingNzd =
      prefs.deliveryMethod === 'pukekohe_pickup' ||
      netSubtotalNzd >= FREE_COURIER_THRESHOLD_NZD ||
      appliedPromo === 'FRANKLIN' ||
      subtotalNzd === 0
        ? 0
        : STANDARD_COURIER_FEE_NZD;
    const donationNzd = prefs.shelterMealDonation ? SHELTER_MEAL_PACK_NZD : 0;
    const totalNzd = Number((netSubtotalNzd + shippingNzd + donationNzd).toFixed(2));
    const freeShippingRemainingNzd = Math.max(0, FREE_COURIER_THRESHOLD_NZD - netSubtotalNzd);
    const freeShippingProgressPct = Math.min(
      100,
      Math.round((netSubtotalNzd / FREE_COURIER_THRESHOLD_NZD) * 100)
    );

    return {
      bagCount,
      appliedPromo,
      subtotalNzd,
      discountNzd,
      netSubtotalNzd,
      shippingNzd,
      donationNzd,
      totalNzd,
      freeShippingRemainingNzd,
      freeShippingProgressPct,
    };
  }, [items, prefs.deliveryMethod, prefs.promoCode, prefs.shelterMealDonation]);

  const value: CartContextValue = {
    items,
    bagOpen,
    openBag,
    closeBag,
    promoCode: prefs.promoCode,
    shelterMealDonation: prefs.shelterMealDonation,
    deliveryMethod: prefs.deliveryMethod,
    setPromoCode,
    setShelterMealDonation,
    setDeliveryMethod,
    addToBag,
    updateQty,
    removeItem,
    clearBag,
    getItemQtyInBag,
    getVariantStock,
    ...totals,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider.');
  }
  return ctx;
}
