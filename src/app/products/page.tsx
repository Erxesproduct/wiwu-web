import React, { Suspense } from "react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { CATALOG } from "@/lib/catalog";

export const metadata = {
  title: "Бүх бүтээгдэхүүн — WiWU Mongolia",
  description: "WiWU Mongolia албан ёсны бүх бүтээгдэхүүн, ангилал, үнэ ба үлдэгдэл.",
};

export default function ProductsPage() {
  return (
    <section className="ww-section" style={{ paddingTop: 40 }}>
      <div className="ww-container">
        <div style={{ marginBottom: 26, maxWidth: 660 }}>
          <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>
            WiWU CATALOG · {CATALOG.stats.inStockProducts} БЭЛЭН / {CATALOG.stats.totalProducts} НИЙТ
          </div>
          <h1 className="ww-display" style={{ fontSize: "clamp(32px, 4vw, 48px)", margin: "8px 0 8px" }}>
            Бүх бүтээгдэхүүн
          </h1>
          <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-muted)" }}>
            Нэр, ангилал, үнийн муж болон хямдралаар шүүж, өөрийн төхөөрөмжид тохирох WiWU бүтээгдэхүүнээ сонгоорой.
          </p>
        </div>

        <Suspense fallback={<div style={{ padding: 40, textAlign: "center" }}>Каталог ачаалж байна...</div>}>
          <CatalogBrowser />
        </Suspense>
      </div>
    </section>
  );
}
