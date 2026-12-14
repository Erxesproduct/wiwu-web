"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Cpu, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import type { Product, ProductVariant } from "@/lib/types";
import { formatMnt } from "@/lib/catalog";
import { useStore } from "@/lib/store-context";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  product: Product;
  related: Product[];
}

export function ProductDetailClient({ product, related }: ProductDetailClientProps) {
  const { addToCart, toggleWishlist, isWishlisted, deliverySettings } = useStore();
  const [activeImage, setActiveImage] = useState(product.images[0] || product.thumbnail);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    product.variants.find((v) => v.inStock) || product.variants[0]
  );
  const [qty, setQty] = useState(1);

  const saved = isWishlisted(product.id);
  const effectivePrice = selectedVariant ? selectedVariant.price : product.price;
  const effectiveInStock = selectedVariant ? selectedVariant.inStock : product.inStock;
  const maxStock = selectedVariant
    ? Math.max(1, selectedVariant.stock)
    : product.hasInventory
    ? Math.max(1, product.stock)
    : 25;

  return (
    <section className="ww-section" style={{ paddingTop: 34 }}>
      <div className="ww-container">
        <div style={{ marginBottom: 22, display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--ink-muted)", flexWrap: "wrap" }}>
          <Link href="/products" style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "var(--electric-blue)", fontWeight: 600 }}>
            <ArrowLeft size={14} /> Бүх бүтээгдэхүүн
          </Link>
          <span>/</span>
          <Link href={`/products?category=${product.categorySlug}`}>{product.categoryLabel}</Link>
          <span>/</span>
          <span>{product.subCategoryLabel}</span>
        </div>

        <div className="ww-grid-asymmetric" style={{ alignItems: "start" }}>
          {/* Gallery */}
          <div>
            <div
              className="ww-card"
              style={{
                padding: 28,
                aspectRatio: "1 / 1",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#ffffff",
              }}
            >
              <img src={activeImage} alt={product.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </div>

            {product.images.length > 1 && (
              <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                {product.images.map((img) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 10,
                      border: activeImage === img ? "2px solid var(--electric-blue)" : "1px solid var(--border-subtle)",
                      background: "#ffffff",
                      padding: 6,
                      cursor: "pointer",
                    }}
                  >
                    <img src={img} alt={product.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 12, color: "var(--ink-muted)" }}>
              <span className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>WiWU · {product.subCategoryLabel}</span>
              <span>· Модель: <strong>{product.modelNumber}</strong></span>
              <span>· SKU: {product.sku}</span>
            </div>

            <h1 className="ww-display" style={{ fontSize: "clamp(26px, 3.4vw, 38px)", margin: "10px 0 14px" }}>
              {product.name}
            </h1>

            <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 28, fontWeight: 700 }}>{formatMnt(effectivePrice)}</span>
              {product.compareAtPrice && (
                <>
                  <span style={{ fontSize: 16, color: "var(--ink-muted)", textDecoration: "line-through" }}>
                    {formatMnt(product.compareAtPrice)}
                  </span>
                  <span style={{ padding: "3px 10px", borderRadius: 6, background: "var(--electric-blue)", color: "#ffffff", fontSize: 12, fontWeight: 700 }}>
                    -{product.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <div style={{ marginBottom: 20 }}>
              {effectiveInStock ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 700, color: "var(--emerald)" }}>
                  <CheckCircle2 size={15} />
                  {product.hasInventory ? `Бэлэн байна (${maxStock} ширхэг)` : "Бэлэн худалдаалж байна"}
                </span>
              ) : (
                <span style={{ fontSize: 13.5, fontWeight: 700, color: "#dc2626" }}>Одоогоор дууссан байна</span>
              )}
            </div>

            {/* Variants */}
            {product.variants.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Хувилбар сонгох:</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {product.variants.map((v) => {
                    const active = selectedVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={!v.inStock}
                        onClick={() => {
                          setSelectedVariant(v);
                          setQty(1);
                        }}
                        style={{
                          padding: "8px 14px",
                          borderRadius: 8,
                          border: active ? "1.5px solid var(--electric-blue)" : "1px solid var(--border-subtle)",
                          background: active ? "var(--graphite)" : "#ffffff",
                          color: active ? "#ffffff" : "var(--ink)",
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: v.inStock ? "pointer" : "not-allowed",
                          opacity: v.inStock ? 1 : 0.45,
                        }}
                      >
                        {v.name} {!v.inStock ? "(Дууссан)" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p style={{ fontSize: 14.5, lineHeight: 1.75, color: "var(--ink-muted)", marginBottom: 22, whiteSpace: "pre-line" }}>
              {product.description}
            </p>

            {/* Verified Compatibility */}
            {product.compatibleModels.length > 0 && (
              <div style={{ marginBottom: 22, padding: 14, borderRadius: 10, background: "var(--cool-gray)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--graphite)", marginBottom: 8 }}>
                  <Cpu size={14} style={{ color: "var(--electric-blue)" }} />
                  <span>Баталгаажсан тохирох загварууд</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {product.compatibleModels.map((m) => (
                    <span key={m} style={{ fontSize: 12, fontWeight: 600, padding: "4px 10px", borderRadius: 6, background: "#ffffff", border: "1px solid var(--border-subtle)" }}>
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Qty + Add to Cart */}
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 22 }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 10,
                  background: "#ffffff",
                  height: 46,
                }}
              >
                <button
                  type="button"
                  aria-label="Тоо багасгах"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  style={{ width: 40, height: "100%", border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <Minus size={14} />
                </button>
                <span data-testid="pdp-qty" style={{ minWidth: 32, textAlign: "center", fontWeight: 700 }}>
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Тоо нэмэх"
                  onClick={() => setQty((q) => Math.min(maxStock, q + 1))}
                  style={{ width: 40, height: "100%", border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <Plus size={14} />
                </button>
              </div>

              <button
                type="button"
                disabled={!effectiveInStock}
                className="ww-btn ww-btn-primary"
                style={{ flex: 1, minWidth: 200 }}
                onClick={() => addToCart(product, qty, selectedVariant)}
              >
                <ShoppingBag size={16} />
                <span>{effectiveInStock ? "Сагсанд нэмэх" : "Дууссан"}</span>
              </button>

              <button
                type="button"
                aria-label="Хадгалах"
                onClick={() => toggleWishlist(product.id, product.name)}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 10,
                  border: "1px solid var(--border-subtle)",
                  background: saved ? "var(--electric-blue)" : "#ffffff",
                  color: saved ? "#ffffff" : "var(--graphite)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Heart size={17} fill={saved ? "currentColor" : "none"} />
              </button>
            </div>

            {/* Trust / Warranty / Delivery specs */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", gap: 12, padding: 14, borderRadius: 10, background: "#ffffff", border: "1px solid var(--border-subtle)", fontSize: 13.5 }}>
                <ShieldCheck size={18} style={{ color: "var(--emerald)", flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>{product.warranty}</strong>
                  <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                    Монгол дахь албан ёсны борлуулагч &ldquo;Алимны хальс&rdquo; дэлгүүр (Бэст Бизнес ХХК).
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 12, padding: 14, borderRadius: 10, background: "#ffffff", border: "1px solid var(--border-subtle)", fontSize: 13.5 }}>
                <Truck size={18} style={{ color: "var(--electric-blue)", flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>{formatMnt(deliverySettings.freeThreshold)}+ үнэгүй хүргэлт (Монгол шуудан)</strong>
                  <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                    {formatMnt(deliverySettings.freeThreshold)}-өөс доош захиалгын хүргэлт {formatMnt(deliverySettings.standardFee)}. Оройн 21:00 хүртэл бүртгэж, 24–48 цагт хүргэнэ (Ням гарагт хүргэлтгүй).
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div style={{ marginTop: 68 }}>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)", marginBottom: 6 }}>Ижил ангиллын бүтээгдэхүүн</div>
            <h2 className="ww-display" style={{ fontSize: 30, margin: "0 0 22px" }}>Төстэй сонголтууд</h2>
            <div className="ww-grid-4">
              {related.map((rp) => (
                <ProductCard key={rp.id} product={rp} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
