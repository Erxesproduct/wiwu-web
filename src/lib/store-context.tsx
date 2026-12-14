"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CartItem, DeliverySettings, OrderStatusKey, Product, ProductVariant, WiwuOrder } from "./types";

export interface ToastNoticeState {
  id: number;
  message: string;
  subtext?: string;
  showOrderAction?: boolean;
}

interface ShowToastOptions {
  subtext?: string;
  showOrderAction?: boolean;
  durationMs?: number;
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: number[];
  orders: WiwuOrder[];
  deliverySettings: DeliverySettings;
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;
  toastMessage: string | null;
  toast: ToastNoticeState | null;
  openCart: () => void;
  closeCart: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  openQuickView: (p: Product) => void;
  closeQuickView: () => void;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => boolean;
  updateCartQty: (productId: number, quantity: number, variantId?: string) => void;
  removeFromCart: (productId: number, variantId?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: number, productName?: string) => void;
  isWishlisted: (productId: number) => boolean;
  saveOrder: (order: WiwuOrder) => void;
  updateOrderStatus: (orderNumber: string, status: OrderStatusKey, note: string) => void;
  refreshDeliverySettings: () => Promise<void>;
  showToast: (msg: string, options?: ShowToastOptions) => void;
  dismissToast: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = "wiwu_cart_v1";
const WISHLIST_KEY = "wiwu_wishlist_v1";
const ORDERS_KEY = "wiwu_orders_v1";

const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  standardFee: 9000,
  freeThreshold: 199000,
  carrier: "Монгол шуудан ХХК",
  eta: "Хүргэлт гарснаас хойш 24–48 цаг",
  cutoffHour: "21:00",
  sundayAvailable: false,
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [orders, setOrders] = useState<WiwuOrder[]>([]);
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings>(DEFAULT_DELIVERY_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<ToastNoticeState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);

  const refreshDeliverySettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings");
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; settings?: DeliverySettings };
        if (data.ok && data.settings) {
          setDeliverySettings(data.settings);
        }
      }
    } catch {
      // keep default verified rules
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setCart(safeRead<CartItem[]>(CART_KEY, []));
      setWishlist(safeRead<number[]>(WISHLIST_KEY, []));
      setOrders(safeRead<WiwuOrder[]>(ORDERS_KEY, []));
      setHydrated(true);
    });
    fetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; settings?: DeliverySettings } | null) => {
        if (!cancelled && data?.ok && data.settings) {
          setDeliverySettings(data.settings);
        }
      })
      .catch(() => {
        // keep default verified rules
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders, hydrated]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((msg: string, options?: ShowToastOptions) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToast({
      id,
      message: msg,
      subtext: options?.subtext,
      showOrderAction: options?.showOrderAction,
    });
    const duration = options?.durationMs ?? (options?.showOrderAction ? 4200 : 3000);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
      toastTimerRef.current = null;
    }, duration);
  }, []);

  const addToCart = useCallback(
    (product: Product, quantity = 1, variant?: ProductVariant): boolean => {
      if (!product.inStock) {
        showToast("Уучлаарай, энэ бүтээгдэхүүн одоогоор дууссан байна.");
        return false;
      }
      if (variant && !variant.inStock) {
        showToast(`${variant.name} сонголт одоогоор дууссан байна.`);
        return false;
      }
      const maxStock = variant
        ? Math.max(1, variant.stock)
        : product.hasInventory
        ? Math.max(1, product.stock)
        : 25;
      const effectivePrice = variant ? variant.price : product.price;
      const variantId = variant?.id;
      const reqQty = Math.max(1, Math.round(quantity));

      let capped = false;
      setCart((prev) => {
        const idx = prev.findIndex(
          (it) => it.productId === product.id && (it.variantId || "") === (variantId || "")
        );
        if (idx >= 0) {
          const current = prev[idx];
          const nextQty = Math.min(maxStock, current.quantity + reqQty);
          if (current.quantity + reqQty > maxStock) capped = true;
          const updated = [...prev];
          updated[idx] = { ...current, quantity: nextQty, maxStock };
          return updated;
        }
        const safeQty = Math.min(maxStock, reqQty);
        if (reqQty > maxStock) capped = true;
        return [
          ...prev,
          {
            productId: product.id,
            variantId,
            variantName: variant?.name,
            name: product.name,
            price: effectivePrice,
            compareAtPrice: product.compareAtPrice,
            image: product.thumbnail,
            quantity: safeQty,
            maxStock,
            sku: product.sku,
            categoryLabel: product.categoryLabel,
          },
        ];
      });

      showToast("Сагслагдлаа", {
        subtext: capped
          ? `${product.name} · Нөөцийн дээд хязгаар (${maxStock} ш)`
          : product.name,
        showOrderAction: true,
        durationMs: 4200,
      });
      setQuickViewProduct(null);
      return true;
    },
    [showToast]
  );

  const updateCartQty = useCallback(
    (productId: number, quantity: number, variantId?: string) => {
      setCart((prev) => {
        if (quantity <= 0) {
          return prev.filter(
            (it) => !(it.productId === productId && (it.variantId || "") === (variantId || ""))
          );
        }
        return prev.map((it) => {
          if (it.productId !== productId || (it.variantId || "") !== (variantId || "")) return it;
          const maxStock = Math.max(1, it.maxStock || 25);
          if (quantity > maxStock) {
            showToast(`Нөөцийн дээд хязгаар: ${maxStock} ширхэг.`);
          }
          return { ...it, quantity: Math.min(maxStock, quantity) };
        });
      });
    },
    [showToast]
  );

  const removeFromCart = useCallback((productId: number, variantId?: string) => {
    setCart((prev) =>
      prev.filter((it) => !(it.productId === productId && (it.variantId || "") === (variantId || "")))
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: number, productName?: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          showToast("Хадгалсан жагсаалтаас хаслаа");
          return prev.filter((id) => id !== productId);
        }
        showToast(productName ? `Хадгаллаа: ${productName}` : "Хадгалсан жагсаалтад нэмлээ");
        return [productId, ...prev];
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback((productId: number) => wishlist.includes(productId), [wishlist]);

  const saveOrder = useCallback(
    (order: WiwuOrder) => {
      setOrders((prev) => [order, ...prev.filter((o) => o.orderNumber !== order.orderNumber)]);
      setCart([]);
      showToast(`Захиалга #${order.orderNumber} бүртгэгдлээ`);
    },
    [showToast]
  );

  const updateOrderStatus = useCallback((orderNumber: string, status: OrderStatusKey, note: string) => {
    const nowIso = new Date().toISOString();
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? {
              ...o,
              status,
              paymentStatus: status === "paid" || status === "confirmed" || status === "delivered" ? "paid" : o.paymentStatus,
              statusHistory: [...o.statusHistory, { status, timestamp: nowIso, note }],
            }
          : o
      )
    );
  }, []);

  const cartCount = useMemo(() => cart.reduce((s, it) => s + it.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((s, it) => s + it.price * it.quantity, 0), [cart]);

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      wishlist,
      orders,
      deliverySettings,
      cartCount,
      cartSubtotal,
      isCartOpen,
      isSearchOpen,
      quickViewProduct,
      toastMessage: toast?.message ?? null,
      toast,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      openSearch: () => setIsSearchOpen(true),
      closeSearch: () => setIsSearchOpen(false),
      openQuickView: (p: Product) => setQuickViewProduct(p),
      closeQuickView: () => setQuickViewProduct(null),
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      saveOrder,
      updateOrderStatus,
      refreshDeliverySettings,
      showToast,
      dismissToast,
    }),
    [
      cart,
      wishlist,
      orders,
      deliverySettings,
      cartCount,
      cartSubtotal,
      isCartOpen,
      isSearchOpen,
      quickViewProduct,
      toast,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      saveOrder,
      updateOrderStatus,
      refreshDeliverySettings,
      showToast,
      dismissToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
