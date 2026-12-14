"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { formatMnt } from "@/lib/catalog";
import { OrderCalculationCard } from "./OrderCalculationCard";

export function CartDrawer() {
  const { cart, cartSubtotal, deliverySettings, isCartOpen, closeCart, updateCartQty, removeFromCart } = useStore();

  useEffect(() => {
    if (!isCartOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const deliveryFee =
    cartSubtotal === 0 || cartSubtotal >= deliverySettings.freeThreshold
      ? 0
      : deliverySettings.standardFee;
  const totalPayable = cartSubtotal + deliveryFee;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "rgba(14, 16, 20, 0.62)",
        display: "flex",
        justifyContent: "flex-end",
      }}
      onClick={closeCart}
    >
      <aside
        aria-label="Худалдан авалтын сагс"
        data-testid="cart-drawer"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(460px, 100vw)",
          height: "100dvh",
          maxHeight: "100dvh",
          background: "var(--soft-white)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "-20px 0 50px rgba(0, 0, 0, 0.3)",
        }}
      >
        <div
          style={{
            flexShrink: 0,
            padding: "16px 18px",
            background: "var(--graphite)",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>WiWU Сагс</div>
            <h2 className="ww-display" style={{ margin: "2px 0 0", fontSize: 20 }}>
              Сонгосон бүтээгдэхүүн ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button type="button" className="ww-icon-btn" onClick={closeCart} aria-label="Сагс хаах">
            <X size={18} />
          </button>
        </div>

        <div
          data-testid="cart-drawer-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overscrollBehavior: "contain",
            WebkitOverflowScrolling: "touch",
            padding: "16px 16px 20px",
          }}
        >
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", paddingBlock: 52 }}>
              <ShoppingBag size={38} style={{ color: "var(--titanium)", margin: "0 auto 12px" }} />
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Таны сагс хоосон байна</div>
              <p style={{ fontSize: 13.5, color: "var(--ink-muted)", marginBottom: 20 }}>
                WiWU-ийн ухаалаг технологийн хэрэгслүүдээс сонгон сагсандаа нэмээрэй.
              </p>
              <Link href="/products" className="ww-btn ww-btn-primary" onClick={closeCart}>
                Бүтээгдэхүүн үзэх
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId || ""}`}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "68px minmax(0, 1fr)",
                    gap: 12,
                    padding: 12,
                    borderRadius: 12,
                    background: "#ffffff",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <Link
                    href={`/products/${item.productId}`}
                    onClick={closeCart}
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: 8,
                      background: "var(--soft-white)",
                      padding: 6,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <img src={item.image} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                  </Link>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--electric-blue)" }}>
                      {item.categoryLabel}
                    </div>
                    <Link
                      href={`/products/${item.productId}`}
                      onClick={closeCart}
                      style={{ fontSize: 13.5, fontWeight: 600, display: "block", marginBottom: 4 }}
                    >
                      {item.name}
                    </Link>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
                      {formatMnt(item.price * item.quantity)}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          border: "1px solid var(--border-subtle)",
                          borderRadius: 8,
                          background: "var(--soft-white)",
                        }}
                      >
                        <button
                          type="button"
                          aria-label="Тоо багасгах"
                          onClick={() => updateCartQty(item.productId, item.quantity - 1, item.variantId)}
                          style={{ width: 30, height: 30, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                        >
                          <Minus size={13} />
                        </button>
                        <span style={{ minWidth: 26, textAlign: "center", fontSize: 13, fontWeight: 700 }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Тоо нэмэх"
                          onClick={() => updateCartQty(item.productId, item.quantity + 1, item.variantId)}
                          style={{ width: 30, height: 30, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <button
                        type="button"
                        aria-label="Сагснаас устгах"
                        onClick={() => removeFromCart(item.productId, item.variantId)}
                        style={{ border: "none", background: "transparent", color: "var(--ink-muted)", cursor: "pointer", padding: 6 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Order Calculation inside scrollable area so it never locks screen height */}
              <div style={{ marginTop: 4 }}>
                <OrderCalculationCard
                  title="Захиалгын тооцоо"
                  items={[]}
                  subtotal={cartSubtotal}
                  deliveryFee={deliveryFee}
                  freeThreshold={deliverySettings.freeThreshold}
                />
              </div>
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div
            data-testid="cart-drawer-footer"
            style={{
              flexShrink: 0,
              padding: "12px 16px calc(14px + env(safe-area-inset-bottom, 0px))",
              borderTop: "1px solid var(--border-subtle)",
              background: "#ffffff",
              boxShadow: "0 -8px 24px rgba(14, 16, 20, 0.08)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10, gap: 10 }}>
              <span style={{ fontSize: 13, color: "var(--ink-muted)", fontWeight: 600 }}>
                Нийт төлөх ({deliveryFee === 0 ? "Хүргэлт үнэгүй" : `Хүргэлт ${formatMnt(deliveryFee)}`})
              </span>
              <strong className="ww-display" style={{ fontSize: 20, color: "var(--deep-graphite)" }}>
                {formatMnt(totalPayable)}
              </strong>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.35fr", gap: 8 }}>
              <Link
                href="/cart"
                className="ww-btn ww-btn-outline"
                style={{ width: "100%", paddingInline: 10, fontSize: 12.5 }}
                onClick={closeCart}
              >
                Сагс үзэх
              </Link>
              <Link
                href="/checkout"
                data-testid="cart-drawer-checkout"
                className="ww-btn ww-btn-primary"
                style={{ width: "100%", paddingInline: 12, fontSize: 13 }}
                onClick={closeCart}
              >
                Захиалга хийх <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
