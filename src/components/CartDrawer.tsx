"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { formatMnt } from "@/lib/catalog";
import { OrderCalculationCard } from "./OrderCalculationCard";

export function CartDrawer() {
  const { cart, cartSubtotal, deliverySettings, isCartOpen, closeCart, updateCartQty, removeFromCart } = useStore();

  if (!isCartOpen) return null;

  const deliveryFee =
    cartSubtotal === 0 || cartSubtotal >= deliverySettings.freeThreshold
      ? 0
      : deliverySettings.standardFee;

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
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(460px, 100vw)",
          height: "100%",
          background: "var(--soft-white)",
          display: "flex",
          flexDirection: "column",
          boxShadow: "-20px 0 50px rgba(0, 0, 0, 0.3)",
        }}
      >
        <div
          style={{
            padding: "18px 20px",
            background: "var(--graphite)",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>WiWU Сагс</div>
            <h2 className="ww-display" style={{ margin: "2px 0 0", fontSize: 22 }}>
              Сонгосон бүтээгдэхүүн ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button type="button" className="ww-icon-btn" onClick={closeCart} aria-label="Сагс хаах">
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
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
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId || ""}`}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "72px minmax(0, 1fr)",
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
                      width: 72,
                      height: 72,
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
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div style={{ padding: 16, borderTop: "1px solid var(--border-subtle)", background: "#ffffff" }}>
            <OrderCalculationCard
              title="Захиалгын тооцоо"
              items={cart.map((c) => ({
                key: `${c.productId}-${c.variantId || ""}`,
                name: c.name,
                unitPrice: c.price,
                quantity: c.quantity,
              }))}
              subtotal={cartSubtotal}
              deliveryFee={deliveryFee}
              freeThreshold={deliverySettings.freeThreshold}
              footerSlot={
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <Link href="/checkout" className="ww-btn ww-btn-primary" style={{ width: "100%" }} onClick={closeCart}>
                    Захиалга хийх <ArrowRight size={15} />
                  </Link>
                  <Link href="/cart" className="ww-btn ww-btn-outline-light" style={{ width: "100%" }} onClick={closeCart}>
                    Сагс дэлгэрэнгүй
                  </Link>
                </div>
              }
            />
          </div>
        )}
      </aside>
    </div>
  );
}
