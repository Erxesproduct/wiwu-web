"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { CATALOG, formatMnt } from "@/lib/catalog";

export function SearchOverlay() {
  const { isSearchOpen, closeSearch } = useStore();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CATALOG.products.filter((p) => p.inStock).slice(0, 6);
    return CATALOG.products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.modelNumber.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.subCategoryLabel.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query]);

  if (!isSearchOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 85,
        background: "rgba(14, 16, 20, 0.65)",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        padding: "76px 16px 24px",
      }}
      onClick={closeSearch}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(680px, 100%)",
          background: "var(--soft-white)",
          borderRadius: 14,
          border: "1px solid var(--border-subtle)",
          boxShadow: "0 28px 60px rgba(0,0,0,0.3)",
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", background: "#ffffff", borderBottom: "1px solid var(--border-subtle)" }}>
          <Search size={18} style={{ color: "var(--electric-blue)" }} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="MacBook цүнх, Powerbank, Type-C Hub, iPhone кейс хайх..."
            style={{ flex: 1, border: "none", outline: "none", fontSize: 15, background: "transparent" }}
          />
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Хайлт хаах"
            style={{ width: 34, height: 34, borderRadius: 8, border: "1px solid var(--border-subtle)", background: "var(--soft-white)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ maxHeight: "62vh", overflowY: "auto", padding: 14 }}>
          {results.length === 0 ? (
            <div style={{ textAlign: "center", padding: 32, color: "var(--ink-muted)" }}>
              &ldquo;{query}&rdquo; хайлтад тохирох бүтээгдэхүүн олдсонгүй.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {results.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.id}`}
                  onClick={closeSearch}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "56px minmax(0, 1fr) auto",
                    gap: 12,
                    alignItems: "center",
                    padding: 10,
                    borderRadius: 10,
                    background: "#ffffff",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <img src={p.thumbnail} alt={p.name} style={{ width: 56, height: 56, objectFit: "contain", borderRadius: 6, background: "var(--soft-white)", padding: 4 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--electric-blue)" }}>{p.subCategoryLabel}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {p.name}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{formatMnt(p.price)}</div>
                    <div style={{ fontSize: 11, color: p.inStock ? "var(--emerald)" : "var(--ink-muted)" }}>
                      {p.inStock ? "Бэлэн" : "Дууссан"}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
