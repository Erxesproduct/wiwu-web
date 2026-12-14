"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { CATALOG } from "@/lib/catalog";

const CATEGORY_LINKS = [
  { href: "/products?category=bag", label: "Цүнх" },
  { href: "/products?category=case", label: "Кейс" },
  { href: "/products?category=power-cables", label: "Цэнэглэгч, кабель" },
  { href: "/products?category=audio", label: "Аудио" },
  { href: "/products?category=mouse-keyboards", label: "Mouse, Keyboard" },
  { href: "/products?category=content-creativity", label: "Бүтээлч хэрэгсэл" },
  { href: "/products?category=protector", label: "Хамгаалалт" },
  { href: "/products?category=in-car", label: "Автомашины хэрэгсэл" },
  { href: "/products?category=smart-watch", label: "Smart Watch" },
];

export function Header() {
  const pathname = usePathname();
  const { cartCount, wishlist, openCart, openSearch } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = Math.max(0, window.scrollY || 0);
        const delta = y - lastScrollY.current;

        setIsScrolled(y > 36);

        if (y <= 110) {
          setIsHidden(false);
        } else if (delta > 8) {
          setIsHidden(true);
        } else if (delta < -8) {
          setIsHidden(false);
        }

        lastScrollY.current = y;
        ticking = false;
      });
    };

    lastScrollY.current = Math.max(0, window.scrollY || 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerHidden = isHidden && !mobileOpen;

  return (
    <>
      <header
        className="ww-header"
        data-scrolled={isScrolled ? "true" : "false"}
        data-hidden={headerHidden ? "true" : "false"}
      >
        <div className="ww-container ww-header-inner">
          <Link href="/" className="ww-logo" onClick={() => setMobileOpen(false)}>
            <span className="ww-logo-main">WiWU</span>
            <span className="ww-logo-tag">Mongolia</span>
          </Link>

          <nav className="ww-nav" aria-label="Үндсэн цэс">
            <Link href="/" className="ww-nav-link" data-active={pathname === "/"}>
              Нүүр
            </Link>
            <Link href="/products" className="ww-nav-link" data-active={pathname.startsWith("/products")}>
              Бүх бүтээгдэхүүн
            </Link>
            <Link href="/delivery" className="ww-nav-link" data-active={pathname === "/delivery"}>
              Хүргэлт & Баталгаа
            </Link>
            <Link href="/faq" className="ww-nav-link" data-active={pathname === "/faq"}>
              Түгээмэл асуулт
            </Link>
            <Link href="/about" className="ww-nav-link" data-active={pathname === "/about"}>
              Бидний тухай
            </Link>
          </nav>

          <div className="ww-header-actions">
            <button type="button" className="ww-icon-btn" onClick={openSearch} aria-label="Бүтээгдэхүүн хайх">
              <Search size={17} />
            </button>

            <Link href="/wishlist" className="ww-icon-btn" aria-label="Хадгалсан бүтээгдэхүүн" style={{ position: "relative" }}>
              <Heart size={17} />
              {wishlist.length > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    minWidth: 17,
                    height: 17,
                    borderRadius: 999,
                    background: "var(--electric-blue)",
                    color: "#ffffff",
                    fontSize: 11,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    paddingInline: 4,
                  }}
                >
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link href="/orders" className="ww-icon-btn" aria-label="Захиалгууд ба бүртгэл">
              <User size={17} />
            </Link>

            <button
              type="button"
              className="ww-icon-btn"
              onClick={openCart}
              aria-label="Сагс нээх"
              style={{
                background: cartCount > 0 ? "var(--electric-blue)" : undefined,
                borderColor: cartCount > 0 ? "var(--electric-blue)" : undefined,
                paddingInline: cartCount > 0 ? 12 : 9,
              }}
            >
              <ShoppingBag size={17} />
              {cartCount > 0 && <span style={{ fontSize: 12, fontWeight: 700 }}>{cartCount}</span>}
            </button>

            <button
              type="button"
              className="ww-icon-btn ww-mobile-toggle"
              onClick={() => setMobileOpen((p) => !p)}
              aria-label={mobileOpen ? "Цэс хаах" : "Цэс нээх"}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Category Quick Ribbon */}
        <div className="ww-cat-bar">
          <div className="ww-container ww-cat-bar-inner">
            {CATEGORY_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="ww-cat-bar-link">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            top: isScrolled ? 50 : 58,
            zIndex: 59,
            background: "var(--graphite)",
            color: "#ffffff",
            overflowY: "auto",
            padding: "18px 18px 40px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {[
              { href: "/", label: "Нүүр" },
              { href: "/products", label: "Бүх бүтээгдэхүүн" },
              ...CATEGORY_LINKS,
              { href: "/delivery", label: "Хүргэлт ба 6 сарын баталгаа" },
              { href: "/faq", label: "Түгээмэл асуулт (FAQ)" },
              { href: "/about", label: "Бидний тухай & 3 салбар" },
              { href: "/orders", label: "Миний захиалгууд" },
              { href: "/admin", label: "Админ удирдлага" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                style={{
                  padding: "12px 4px",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 15,
                  fontWeight: 600,
                }}
              >
                <span>{item.label}</span>
                <ArrowRight size={14} style={{ opacity: 0.45 }} />
              </Link>
            ))}
          </div>

          <div
            style={{
              marginTop: 20,
              padding: 16,
              borderRadius: 12,
              background: "rgba(255,255,255,0.05)",
              fontSize: 13,
              color: "var(--titanium)",
            }}
          >
            <strong style={{ color: "#ffffff", display: "block", marginBottom: 4 }}>
              Албан ёсны борлуулагч — Алимны хальс
            </strong>
            <div>Утас: {CATALOG.shop.phone}</div>
            <div>Имэйл: {CATALOG.shop.email}</div>
          </div>
        </div>
      )}
    </>
  );
}
