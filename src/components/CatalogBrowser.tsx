"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { CATALOG } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";

type SortMode = "newest" | "price_asc" | "price_desc" | "popular" | "sale";

function CatalogBrowserInner({
  initialCat,
  initialSort,
}: {
  initialCat: string;
  initialSort: SortMode;
}) {
  const router = useRouter();
  const initialCatInfo = CATALOG.categories.find((c) => c.slug === initialCat);
  const initialInStock = initialCatInfo ? initialCatInfo.inStockCount > 0 : true;

  const [category, setCategory] = useState<string>(initialCat);
  const [priceRange, setPriceRange] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortMode>(initialSort);
  const [onlyInStock, setOnlyInStock] = useState<boolean>(initialInStock);
  const [onlySale, setOnlySale] = useState<boolean>(initialSort === "sale");
  const [query, setQuery] = useState<string>("");

  const handleCategoryChange = (nextCat: string) => {
    setCategory(nextCat);
    const catInfo = CATALOG.categories.find((c) => c.slug === nextCat);
    if (catInfo && catInfo.inStockCount === 0) {
      setOnlyInStock(false);
    }
    const params = new URLSearchParams();
    if (nextCat !== "all") params.set("category", nextCat);
    if (sortBy !== "newest") params.set("sort", sortBy);
    const qs = params.toString();
    router.replace(qs ? `/products?${qs}` : "/products", { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = CATALOG.products.filter((p) => {
      if (category !== "all" && p.categorySlug !== category) return false;
      if (onlyInStock && !p.inStock) return false;
      if (onlySale && p.discountPercent <= 0) return false;
      if (priceRange === "under_50k" && p.price >= 50000) return false;
      if (priceRange === "50k_150k" && (p.price < 50000 || p.price > 150000)) return false;
      if (priceRange === "over_150k" && p.price <= 150000) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.modelNumber.toLowerCase().includes(q) &&
        !p.categoryLabel.toLowerCase().includes(q) &&
        !p.subCategoryLabel.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "price_asc") return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === "popular") return [...list].sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.id - a.id);
    if (sortBy === "sale") return [...list].sort((a, b) => b.discountPercent - a.discountPercent);
    return list;
  }, [category, priceRange, sortBy, onlyInStock, onlySale, query]);

  const clearAll = () => {
    setCategory("all");
    setPriceRange("all");
    setSortBy("newest");
    setOnlySale(false);
    setQuery("");
    router.replace("/products", { scroll: false });
  };

  return (
    <div>
      <div className="ww-card" style={{ padding: 18, marginBottom: 26, display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="ww-filter-grid">
          <div className="ww-filter-search" style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label htmlFor="ww-search" style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-muted)" }}>
              Хайлт
            </label>
            <div style={{ position: "relative" }}>
              <Search size={16} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "var(--electric-blue)" }} />
              <input
                id="ww-search"
                type="text"
                className="ww-input"
                style={{ paddingLeft: 38 }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Нэр, модель эсвэл төрлөөр хайх..."
              />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label htmlFor="ww-cat" style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-muted)" }}>
              Ангилал
            </label>
            <select id="ww-cat" className="ww-select" value={category} onChange={(e) => handleCategoryChange(e.target.value)}>
              <option value="all">Бүх ангилал</option>
              {CATALOG.categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.mnName} ({c.inStockCount > 0 ? `${c.inStockCount} бэлэн` : `${c.totalCount} загвар`})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label htmlFor="ww-price" style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-muted)" }}>
              Үнийн муж
            </label>
            <select id="ww-price" className="ww-select" value={priceRange} onChange={(e) => setPriceRange(e.target.value)}>
              <option value="all">Бүх үнэ</option>
              <option value="under_50k">50,000₮ хүртэл</option>
              <option value="50k_150k">50,000₮ – 150,000₮</option>
              <option value="over_150k">150,000₮-өөс дээш</option>
            </select>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label htmlFor="ww-sort" style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-muted)" }}>
              Эрэмбэлэх
            </label>
            <select id="ww-sort" className="ww-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
              <option value="newest">Шинэ нь эхэнд</option>
              <option value="popular">Эрэлттэй</option>
              <option value="price_asc">Үнэ: Бага → Их</option>
              <option value="price_desc">Үнэ: Их → Бага</option>
              <option value="sale">Хямдралтай</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, paddingTop: 6, borderTop: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <input type="checkbox" checked={onlyInStock} onChange={(e) => setOnlyInStock(e.target.checked)} style={{ accentColor: "var(--electric-blue)", width: 16, height: 16 }} />
              <span>Зөвхөн бэлэн</span>
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <input type="checkbox" checked={onlySale} onChange={(e) => setOnlySale(e.target.checked)} style={{ accentColor: "var(--electric-blue)", width: 16, height: 16 }} />
              <span>Хямдралтай ({CATALOG.stats.onSaleProducts})</span>
            </label>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 13, color: "var(--ink-muted)", display: "inline-flex", alignItems: "center", gap: 5 }}>
              <SlidersHorizontal size={13} />
              <strong>{filtered.length}</strong> бүтээгдэхүүн
            </span>
            {(category !== "all" || priceRange !== "all" || onlySale || query) && (
              <button
                type="button"
                onClick={clearAll}
                style={{ border: "none", background: "transparent", color: "var(--electric-blue)", fontSize: 12.5, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                <X size={13} /> Цэвэрлэх
              </button>
            )}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ww-card" style={{ padding: "54px 20px", textAlign: "center" }}>
          <h3 className="ww-display" style={{ fontSize: 24, margin: "0 0 8px" }}>Тохирох бүтээгдэхүүн олдсонгүй</h3>
          <p style={{ color: "var(--ink-muted)", fontSize: 14, marginBottom: 18 }}>
            {onlyInStock
              ? "Энэ ангилал эсвэл шүүлтүүрт одоогоор бэлэн бүтээгдэхүүн алга байна. Дууссан бүтээгдэхүүнүүдийг оролцуулан харах эсвэл шүүлтүүрээ цэвэрлэж үзээрэй."
              : "Шүүлтүүрээ цэвэрлэх эсвэл хайлтын үгээ өөрчилж үзээрэй."}
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
            {onlyInStock && (
              <button type="button" className="ww-btn ww-btn-outline" onClick={() => setOnlyInStock(false)}>
                Дууссан бүтээгдэхүүнийг харах
              </button>
            )}
            <button type="button" className="ww-btn ww-btn-primary" onClick={clearAll}>
              Шүүлтүүр цэвэрлэх
            </button>
          </div>
        </div>
      ) : (
        <div className="ww-grid-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export function CatalogBrowser() {
  const searchParams = useSearchParams();
  const urlCat = searchParams.get("category") || "all";
  const rawSort = searchParams.get("sort") || "newest";
  const urlSort: SortMode =
    rawSort === "price_asc" ||
    rawSort === "price_desc" ||
    rawSort === "popular" ||
    rawSort === "sale"
      ? rawSort
      : "newest";

  return (
    <CatalogBrowserInner
      key={`${urlCat}:${urlSort}`}
      initialCat={urlCat}
      initialSort={urlSort}
    />
  );
}
