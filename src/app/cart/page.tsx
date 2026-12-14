"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatMnt } from "@/lib/catalog";
import { useStore } from "@/lib/store-context";
import { OrderCalculationCard } from "@/components/OrderCalculationCard";

export default function CartPage() {
  const { cart, cartSubtotal, deliverySettings, updateCartQty, removeFromCart, clearCart } = useStore();

  const deliveryFee =
    cart.length === 0
      ? 0
      : cartSubtotal >= deliverySettings.freeThreshold
      ? 0
      : deliverySettings.standardFee;

  return (
    <div style={{ padding: "36px 0 80px" }}>
      <div className="ww-container">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 28,
          }}
        >
          <div>
            <span className="ww-eyebrow">Сагс · Ухаалаг тооцоолол</span>
            <h1 className="ww-display" style={{ fontSize: "clamp(1.85rem, 3.4vw, 2.75rem)", margin: "6px 0 0" }}>
              Таны сагс
            </h1>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              style={{
                border: "none",
                background: "transparent",
                color: "var(--ink-muted)",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              Сагс цэвэрлэх
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="ww-card" style={{ padding: "64px 24px", textAlign: "center" }}>
            <ShoppingBag size={44} strokeWidth={1.3} style={{ color: "var(--titanium)", marginBottom: 14 }} />
            <h2 className="ww-display" style={{ fontSize: 26, margin: "0 0 8px" }}>
              Таны сагс одоогоор хоосон байна
            </h2>
            <p style={{ color: "var(--ink-muted)", fontSize: 14.5, maxWidth: 460, margin: "0 auto 24px" }}>
              {formatMnt(deliverySettings.freeThreshold)}-өөс дээш худалдан авалтад Монгол шуудангийн хүргэлт үнэгүй.
            </p>
            <Link href="/products" className="ww-btn ww-btn-primary">
              Бүх бүтээгдэхүүн үзэх <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="ww-checkout-grid">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId || "default"}`}
                  className="ww-card"
                  data-testid={`cart-item-${item.productId}`}
                  style={{
                    padding: 18,
                    display: "grid",
                    gridTemplateColumns: "92px 1fr",
                    gap: 16,
                    alignItems: "center",
                  }}
                >
                  <Link
                    href={`/products/${item.productId}`}
                    style={{
                      width: 92,
                      height: 92,
                      borderRadius: 12,
                      background: "var(--soft-white)",
                      border: "1px solid var(--border-subtle)",
                      overflow: "hidden",
                      display: "block",
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{ width: "100%", height: "100%", objectFit: "contain", padding: 8 }}
                    />
                  </Link>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--electric-blue)" }}>
                      {item.categoryLabel}
                    </div>
                    <Link
                      href={`/products/${item.productId}`}
                      style={{
                        display: "block",
                        fontWeight: 700,
                        fontSize: 15.5,
                        color: "var(--deep-graphite)",
                        marginTop: 2,
                      }}
                    >
                      {item.name}
                    </Link>
                    {item.variantName && (
                      <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
                        Сонголт: {item.variantName}
                      </div>
                    )}
                    <div style={{ fontSize: 13, color: "var(--ink-muted)", marginTop: 4 }}>
                      Нэгж үнэ: <strong style={{ color: "var(--deep-graphite)" }}>{formatMnt(item.price)}</strong>
                      <span style={{ marginLeft: 10 }}>· Нөөц: {item.maxStock} ш</span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 12,
                        marginTop: 14,
                      }}
                    >
                      <div style={{ display: "inline-flex", alignItems: "center", border: "1px solid var(--border-strong)", borderRadius: 10 }}>
                        <button
                          type="button"
                          aria-label="Тоо багасгах"
                          data-testid={`qty-dec-${item.productId}`}
                          onClick={() => updateCartQty(item.productId, item.quantity - 1, item.variantId)}
                          style={{ width: 34, height: 34, border: "none", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center" }}
                        >
                          <Minus size={14} />
                        </button>
                        <span
                          data-testid={`qty-val-${item.productId}`}
                          style={{ minWidth: 34, textAlign: "center", fontWeight: 700, fontSize: 14 }}
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Тоо нэмэх"
                          data-testid={`qty-inc-${item.productId}`}
                          disabled={item.quantity >= item.maxStock}
                          onClick={() => updateCartQty(item.productId, item.quantity + 1, item.variantId)}
                          style={{
                            width: 34,
                            height: 34,
                            border: "none",
                            background: "transparent",
                            cursor: item.quantity >= item.maxStock ? "not-allowed" : "pointer",
                            opacity: item.quantity >= item.maxStock ? 0.4 : 1,
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <strong className="ww-display" style={{ fontSize: 17 }}>
                          {formatMnt(item.price * item.quantity)}
                        </strong>
                        <button
                          type="button"
                          aria-label="Сагснаас хасах"
                          data-testid={`remove-item-${item.productId}`}
                          onClick={() => removeFromCart(item.productId, item.variantId)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "var(--ink-muted)",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 12.5,
                            fontWeight: 600,
                          }}
                        >
                          <Trash2 size={15} /> Хасах
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <div style={{ marginTop: 6 }}>
                <Link href="/products" style={{ fontSize: 13.5, fontWeight: 700, color: "var(--electric-blue)" }}>
                  ← Худалдан авалт үргэлжлүүлэх
                </Link>
              </div>
            </div>

            <div className="ww-sticky-summary">
              <OrderCalculationCard
                title="Захиалгын тооцоо"
                items={cart.map((c) => ({
                  key: `${c.productId}-${c.variantId || "default"}`,
                  name: c.variantName ? `${c.name} (${c.variantName})` : c.name,
                  unitPrice: c.price,
                  quantity: c.quantity,
                }))}
                subtotal={cartSubtotal}
                deliveryFee={deliveryFee}
                freeThreshold={deliverySettings.freeThreshold}
                footerSlot={
                  <Link href="/checkout" className="ww-btn ww-btn-accent" style={{ width: "100%" }}>
                    Захиалга баталгаажуулах <ArrowRight size={15} />
                  </Link>
                }
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
