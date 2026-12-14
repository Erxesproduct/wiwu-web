"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { CATALOG } from "@/lib/catalog";
import { useStore } from "@/lib/store-context";
import { ProductCard } from "@/components/ProductCard";

export default function WishlistPage() {
  const { wishlist } = useStore();
  const products = CATALOG.products.filter((p) => wishlist.includes(p.id));

  return (
    <div style={{ padding: "36px 0 80px" }}>
      <div className="ww-container">
        <div style={{ marginBottom: 28 }}>
          <span className="ww-eyebrow">Хадгалсан жагсаалт</span>
          <h1 className="ww-display" style={{ fontSize: "clamp(1.85rem, 3.4vw, 2.75rem)", margin: "6px 0 0" }}>
            Хадгалсан бүтээгдэхүүнүүд
          </h1>
        </div>

        {products.length === 0 ? (
          <div className="ww-card" style={{ padding: "60px 24px", textAlign: "center" }}>
            <Heart size={42} strokeWidth={1.3} style={{ color: "var(--titanium)", marginBottom: 14 }} />
            <h2 className="ww-display" style={{ fontSize: 24, margin: "0 0 8px" }}>
              Хадгалсан бүтээгдэхүүн алга байна
            </h2>
            <p style={{ color: "var(--ink-muted)", fontSize: 14.5, maxWidth: 420, margin: "0 auto 22px" }}>
              Сонирхсон бүтээгдэхүүнийхээ зүрх товчийг дарж дараа нь хялбар олохоор хадгалаарай.
            </p>
            <Link href="/products" className="ww-btn ww-btn-primary">
              Каталог үзэх <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="ww-grid-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
