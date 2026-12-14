"use client";

import React from "react";
import Link from "next/link";
import { Eye, Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatMnt } from "@/lib/catalog";
import { useStore } from "@/lib/store-context";

interface ProductCardProps {
  product: Product;
  darkSurface?: boolean;
}

export function ProductCard({ product, darkSurface = false }: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted, openQuickView } = useStore();
  const saved = isWishlisted(product.id);

  return (
    <article
      className="ww-product-card"
      style={
        darkSurface
          ? {
              background: "rgba(255, 255, 255, 0.05)",
              borderColor: "rgba(255, 255, 255, 0.12)",
              color: "#ffffff",
            }
          : undefined
      }
    >
      <div
        className="ww-product-media"
        style={darkSurface ? { background: "#ffffff" } : undefined}
      >
        <Link
          href={`/products/${product.id}`}
          style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <img src={product.thumbnail} alt={product.name} loading="lazy" />
        </Link>

        {/* Badges */}
        <div style={{ position: "absolute", top: 10, left: 10, display: "flex", flexDirection: "column", gap: 5 }}>
          {!product.inStock ? (
            <span
              style={{
                background: "rgba(23, 25, 29, 0.85)",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: 6,
              }}
            >
              Дууссан
            </span>
          ) : product.discountPercent > 0 ? (
            <span
              style={{
                background: "var(--electric-blue)",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: 6,
              }}
            >
              -{product.discountPercent}%
            </span>
          ) : product.isBestseller ? (
            <span
              style={{
                background: "var(--graphite)",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: 6,
              }}
            >
              Эрэлттэй
            </span>
          ) : null}
        </div>

        {/* Quick actions */}
        <div style={{ position: "absolute", top: 10, right: 10, display: "flex", flexDirection: "column", gap: 6 }}>
          <button
            type="button"
            aria-label="Хадгалах"
            onClick={() => toggleWishlist(product.id, product.name)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: "1px solid rgba(23,25,29,0.12)",
              background: saved ? "var(--electric-blue)" : "rgba(255,255,255,0.94)",
              color: saved ? "#ffffff" : "var(--graphite)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Heart size={15} fill={saved ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            aria-label="Түргэн харах"
            onClick={() => openQuickView(product)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: "1px solid rgba(23,25,29,0.12)",
              background: "rgba(255,255,255,0.94)",
              color: "var(--graphite)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Eye size={15} />
          </button>
        </div>
      </div>

      <div className="ww-product-body">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 6,
            fontSize: 11,
            fontWeight: 700,
            color: darkSurface ? "var(--titanium)" : "var(--electric-blue)",
          }}
        >
          <span>{product.subCategoryLabel}</span>
          <span
            style={{
              fontWeight: 600,
              color: product.inStock ? "var(--emerald)" : "var(--ink-muted)",
            }}
          >
            {product.inStock ? (product.hasInventory ? `Бэлэн (${product.stock})` : "Бэлэн") : "Дууссан"}
          </span>
        </div>

        <Link
          href={`/products/${product.id}`}
          className="ww-product-title"
          style={darkSurface ? { color: "#ffffff" } : undefined}
        >
          {product.name}
        </Link>

        <div
          className="ww-product-footer"
          style={darkSurface ? { borderTopColor: "rgba(255,255,255,0.12)" } : undefined}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 15.5, fontWeight: 700, color: darkSurface ? "#ffffff" : "var(--graphite)" }}>
              {formatMnt(product.price)}
            </span>
            {product.compareAtPrice && (
              <span
                style={{
                  fontSize: 12,
                  color: darkSurface ? "var(--titanium)" : "var(--ink-muted)",
                  textDecoration: "line-through",
                }}
              >
                {formatMnt(product.compareAtPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={() => addToCart(product, 1)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              minHeight: 36,
              padding: "7px 13px",
              borderRadius: 8,
              border: "none",
              background: !product.inStock ? "rgba(185,192,200,0.3)" : "var(--electric-blue)",
              color: !product.inStock ? "var(--ink-muted)" : "#ffffff",
              fontSize: 12,
              fontWeight: 700,
              cursor: product.inStock ? "pointer" : "not-allowed",
              whiteSpace: "nowrap",
            }}
          >
            <ShoppingBag size={13} />
            <span>{product.inStock ? "Сагсанд" : "Дууссан"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
