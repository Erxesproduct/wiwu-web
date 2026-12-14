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
  const { toastMessage } = useStore();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        bottom: 24,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 100,
        background: "var(--obsidian)",
        color: "#ffffff",
        border: "1px solid rgba(255,255,255,0.14)",
        padding: "12px 20px",
        borderRadius: 999,
        boxShadow: "0 18px 40px rgba(0,0,0,0.34)",
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        fontSize: 13.5,
        fontWeight: 600,
        maxWidth: "calc(100vw - 32px)",
      }}
    >
      <CheckCircle2 size={16} style={{ color: "var(--emerald)", flexShrink: 0 }} />
      <span>{toastMessage}</span>
    </div>
  );
}
