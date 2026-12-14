"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShoppingBag, X } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { formatMnt } from "@/lib/catalog";

export function QuickViewModal() {
  const { quickViewProduct, closeQuickView, addToCart } = useStore();
  if (!quickViewProduct) return null;
  const p = quickViewProduct;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 90,
        background: "rgba(14, 16, 20, 0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={closeQuickView}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(760px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#ffffff",
          borderRadius: 16,
          padding: 24,
          position: "relative",
        }}
      >
        <button
          type="button"
          onClick={closeQuickView}
          aria-label="Хаах"
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            width: 36,
            height: 36,
            borderRadius: 8,
            border: "1px solid var(--border-subtle)",
            background: "var(--soft-white)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X size={16} />
        </button>

        <div className="ww-grid-2" style={{ alignItems: "center" }}>
          <div style={{ background: "var(--soft-white)", borderRadius: 12, padding: 20, aspectRatio: "1 / 1", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <img src={p.thumbnail} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </div>

          <div>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>{p.subCategoryLabel} · {p.modelNumber}</div>
            <h3 className="ww-display" style={{ fontSize: 26, margin: "8px 0 10px" }}>{p.name}</h3>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 12 }}>
              <strong style={{ fontSize: 22 }}>{formatMnt(p.price)}</strong>
              {p.compareAtPrice && (
                <span style={{ fontSize: 14, color: "var(--ink-muted)", textDecoration: "line-through" }}>
                  {formatMnt(p.compareAtPrice)}
                </span>
              )}
            </div>
            <p style={{ fontSize: 14, color: "var(--ink-muted)", lineHeight: 1.65, marginBottom: 18 }}>
              {p.description}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                type="button"
                disabled={!p.inStock}
                className="ww-btn ww-btn-primary"
                onClick={() => addToCart(p, 1)}
              >
                <ShoppingBag size={15} />
                {p.inStock ? "Сагсанд нэмэх" : "Дууссан"}
              </button>
              <Link href={`/products/${p.id}`} className="ww-btn ww-btn-outline-dark" onClick={closeQuickView}>
                Дэлгэрэнгүй үзэх <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ToastNotice() {
  const { toast, cartCount, cartSubtotal, dismissToast } = useStore();
  if (!toast) return null;

  if (toast.showOrderAction) {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="cart-toast"
        className="ww-cart-toast"
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
          <CheckCircle2 size={18} style={{ color: "var(--emerald)", flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: "#ffffff", lineHeight: 1.25 }}>
              {toast.message}
              {cartCount > 0 && (
                <span style={{ color: "var(--titanium)", fontWeight: 600, marginLeft: 6, fontSize: 12 }}>
                  ({cartCount} ш · {formatMnt(cartSubtotal)})
                </span>
              )}
            </div>
            {toast.subtext && (
              <div
                style={{
                  fontSize: 12,
                  color: "var(--titanium)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  marginTop: 2,
                }}
              >
                {toast.subtext}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          <Link
            href="/checkout"
            data-testid="cart-toast-checkout"
            onClick={dismissToast}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "8px 13px",
              borderRadius: 999,
              background: "var(--electric-blue)",
              color: "#ffffff",
              fontSize: 12.5,
              fontWeight: 700,
              whiteSpace: "nowrap",
            }}
          >
            Захиалга хийх <ArrowRight size={13} />
          </Link>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Мэдэгдэл хаах"
            style={{
              width: 28,
              height: 28,
              borderRadius: 999,
              border: "none",
              background: "rgba(255,255,255,0.08)",
              color: "var(--titanium)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="ww-simple-toast"
    >
      <CheckCircle2 size={16} style={{ color: "var(--emerald)", flexShrink: 0 }} />
      <span>{toast.message}</span>
    </div>
  );
}
