import React from "react";
import Link from "next/link";
import { ArrowRight, BatteryCharging, Headphones, MapPin, Phone, ShieldCheck, Truck } from "lucide-react";
import { CATALOG, formatMnt, getCategories, getProductsByCategory } from "@/lib/catalog";
import { DeviceFinder } from "@/components/DeviceFinder";
import { ProductCard } from "@/components/ProductCard";

export default function HomePage() {
  const categories = getCategories();
  const inStockAll = CATALOG.products.filter((p) => p.inStock);

  // Deduplicated curated homepage sections
  const usedIds = new Set<number>();
  const takeUnique = (list: typeof inStockAll, count: number) => {
    const out: typeof inStockAll = [];
    for (const item of list) {
      if (out.length >= count) break;
      if (!usedIds.has(item.id)) {
        usedIds.add(item.id);
        out.push(item);
      }
    }
    return out;
  };

  const newArrivals = takeUnique(inStockAll, 6);
  const workspacePicks = takeUnique(
    [...getProductsByCategory("mouse-keyboards", true), ...getProductsByCategory("content-creativity", true)],
    3
  );
  const travelPicks = takeUnique(getProductsByCategory("bag", true), 3);
  const powerPicks = takeUnique(getProductsByCategory("power-cables", true), 4);
  const audioPicks = takeUnique(getProductsByCategory("audio", true), 3);
  const bestsellers = takeUnique(
    inStockAll.filter((p) => p.isBestseller || p.isFeatured),
    4
  );
  const saleProducts = takeUnique(
    inStockAll.filter((p) => p.discountPercent > 0).sort((a, b) => b.discountPercent - a.discountPercent),
    4
  );

  return (
    <>
      {/* 1. HERO — PREMIUM SMART TECH LIFESTYLE */}
      <section className="ww-hero">
        <img
          src="/images/scenes/hero-wiwu-desktop.webp"
          alt="WiWU Mongolia — Modern smart workspace with laptop bag, powerbank, USB-C hub, audio and keyboard"
          className="ww-hero-bg"
        />
        <div className="ww-hero-scrim" />

        <div className="ww-hero-mobile-media">
          <img
            src="/images/scenes/hero-wiwu-mobile.webp"
            alt="WiWU Mongolia — Smart tech accessories collection"
          />
        </div>

        <div className="ww-container">
          <div className="ww-hero-content">
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>
              WiWU MONGOLIA · OFFICIAL DISTRIBUTOR
            </div>
            <h1 className="ww-display ww-hero-title">TECHNOLOGY, IN YOUR ELEMENT.</h1>
            <p className="ww-hero-sub">
              Таны ажил, аялал, өдөр тутмын амьдралыг илүү ухаалаг болгох технологийн хэрэгслүүд.
            </p>
            <div className="ww-hero-actions">
              <Link href="/products" className="ww-btn ww-btn-primary">
                БҮХ БҮТЭЭГДЭХҮҮН <ArrowRight size={15} />
              </Link>
              <Link href="/products?sort=newest" className="ww-btn ww-btn-outline-light">
                ШИНЭ БҮТЭЭГДЭХҮҮН
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. VISUAL CATEGORY DISCOVERY (9 LARGE VISUAL TILES) */}
      <section className="ww-section" style={{ background: "var(--soft-white)" }}>
        <div className="ww-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 28 }}>
            <div>
              <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>
                9 ҮНДСЭН АНГИЛАЛ · {CATALOG.stats.inStockProducts} БЭЛЭН БҮТЭЭГДЭХҮҮН
              </div>
              <h2 className="ww-display" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", margin: "6px 0 0" }}>
                Технологийн ангиллаар сонгох
              </h2>
            </div>
            <Link href="/products" style={{ fontSize: 13.5, fontWeight: 700, color: "var(--electric-blue)", display: "inline-flex", alignItems: "center", gap: 6 }}>
              Бүгдийг үзэх <ArrowRight size={14} />
            </Link>
          </div>

          <div className="ww-cat-grid">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/products?category=${cat.slug}`}
                className="ww-card"
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1fr) 110px",
                  gap: 14,
                  padding: 18,
                  alignItems: "center",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--electric-blue)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    {cat.enName}
                  </div>
                  <h3 style={{ margin: "4px 0 6px", fontSize: 17, fontWeight: 700 }}>{cat.mnName}</h3>
                  <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "var(--ink-muted)", lineHeight: 1.5 }}>
                    {cat.description}
                  </p>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--graphite)" }}>
                    {cat.inStockCount} бэлэн →
                  </span>
                </div>
                <div
                  style={{
                    width: 110,
                    height: 110,
                    borderRadius: 12,
                    background: "var(--soft-white)",
                    padding: 10,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <img
                    src={cat.representativeImage}
                    alt={cat.mnName}
                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. SMART DEVICE COMPATIBILITY FINDER */}
      <DeviceFinder />

      {/* 4. NEW ARRIVALS — HORIZONTAL PRODUCT RAIL */}
      <section className="ww-section" style={{ background: "#ffffff" }}>
        <div className="ww-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
            <div>
              <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>NEW ARRIVALS</div>
              <h2 className="ww-display" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", margin: "6px 0 0" }}>
                Шинээр ирсэн бүтээгдэхүүнүүд
              </h2>
            </div>
            <Link href="/products?sort=newest" className="ww-btn ww-btn-outline-dark" style={{ minHeight: 38, padding: "7px 16px" }}>
              Бүх шинэ бараа <ArrowRight size={14} />
            </Link>
          </div>

          <div className="ww-rail">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. SMART WORKSPACE COLLECTION (LIGHT EDITORIAL ASYMMETRIC SHOWCASE) */}
      <section className="ww-section" style={{ background: "var(--cool-gray)" }}>
        <div className="ww-container">
          <div className="ww-grid-asymmetric">
            <div style={{ borderRadius: 18, overflow: "hidden", border: "1px solid var(--border-subtle)", boxShadow: "var(--shadow-card)" }}>
              <img
                src="/images/scenes/scene-workspace.webp"
                alt="WiWU Smart Workspace — iPad keyboard, silent mouse and desk accessories"
                style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover" }}
              />
            </div>

            <div style={{ minWidth: 0 }}>
              <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>SMART WORKSPACE COLLECTION</div>
              <h2 className="ww-display" style={{ fontSize: "clamp(30px, 3.8vw, 46px)", margin: "8px 0 12px" }}>
                Цэгцтэй, бүтээмжтэй ажлын ширээ
              </h2>
              <p style={{ fontSize: 15, color: "var(--ink-muted)", margin: "0 0 22px", lineHeight: 1.7 }}>
                Утасгүй гар, чимээгүй хулгана, iPad Stylus үзэг болон алюминум тавиурууд — бүтээмжийг тань шинэ түвшинд хүргэнэ.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
                {workspacePicks.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.id}`}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "60px minmax(0, 1fr) auto",
                      gap: 12,
                      alignItems: "center",
                      padding: 12,
                      borderRadius: 12,
                      background: "#ffffff",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <img src={p.thumbnail} alt={p.name} style={{ width: 60, height: 60, objectFit: "contain", background: "var(--soft-white)", borderRadius: 8, padding: 4 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--electric-blue)" }}>{p.subCategoryLabel}</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</div>
                    </div>
                    <strong style={{ whiteSpace: "nowrap", fontSize: 14.5 }}>{formatMnt(p.price)}</strong>
                  </Link>
                ))}
              </div>

              <Link href="/products?category=mouse-keyboards" className="ww-btn ww-btn-dark">
                Ажлын ширээний хэрэгслүүд <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. TRAVEL & MOBILE LIFESTYLE (MIDNIGHT NAVY BENTO SHOWCASE) */}
      <section className="ww-section" style={{ background: "var(--navy)", color: "#ffffff" }}>
        <div className="ww-container">
          <div className="ww-grid-asymmetric" style={{ marginBottom: 32 }}>
            <div>
              <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>TRAVEL & MOBILE LIFESTYLE</div>
              <h2 className="ww-display" style={{ fontSize: "clamp(30px, 3.8vw, 48px)", margin: "8px 0 12px" }}>
                Хаана ч авч явахад найдвартай хамгаалалт
              </h2>
              <p style={{ fontSize: 15, color: "var(--titanium)", margin: "0 0 24px", lineHeight: 1.72 }}>
                Ус нэвтэрдэггүй материалтай зөөврийн компьютерын цүнх, үүргэвч, хавтас болон технологийн хэрэгслийн органайзер уут.
              </p>
              <Link href="/products?category=bag" className="ww-btn ww-btn-primary">
                Бүх цүнх ба аяллын хэрэгсэл <ArrowRight size={15} />
              </Link>
            </div>

            <div className="ww-grid-2" style={{ gap: 14 }}>
              <div style={{ borderRadius: 14, overflow: "hidden", border: "1px solid var(--border-dark)" }}>
                <img src="/images/scenes/scene-bag-sleeve.webp" alt="WiWU Laptop Sleeve" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover" }} />
              </div>
              <div style={{ borderRadius: 14, overflow: "hidden", border: "1px solid var(--border-dark)" }}>
                <img src="/images/scenes/scene-travel-pack.webp" alt="WiWU Travel Tech Backpack" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover" }} />
              </div>
            </div>
          </div>

          <div className="ww-grid-3">
            {travelPicks.map((p) => (
              <ProductCard key={p.id} product={p} darkSurface />
            ))}
          </div>
        </div>
      </section>

      {/* 7. POWER & CHARGING SHOWCASE */}
      <section className="ww-section" style={{ background: "var(--soft-white)" }}>
        <div className="ww-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 26 }}>
            <div>
              <div className="ww-eyebrow" style={{ color: "var(--electric-blue)", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <BatteryCharging size={14} /> POWER & CHARGING
              </div>
              <h2 className="ww-display" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", margin: "6px 0 0" }}>
                Хурдан цэнэглэгч, Powerbank ба Type-C Hub
              </h2>
            </div>
            <Link href="/products?category=power-cables" className="ww-btn ww-btn-outline-dark" style={{ minHeight: 38, padding: "7px 16px" }}>
              Бүх цэнэглэгч & кабель <ArrowRight size={14} />
            </Link>
          </div>

          <div className="ww-grid-4">
            {powerPicks.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 8. AUDIO COLLECTION (DEEP GRAPHITE STUDIO SHOWCASE) */}
      <section className="ww-section" style={{ background: "var(--graphite)", color: "#ffffff" }}>
        <div className="ww-container">
          <div className="ww-grid-asymmetric" style={{ marginBottom: 30 }}>
            <div style={{ borderRadius: 16, overflow: "hidden", border: "1px solid var(--border-dark)" }}>
              <img
                src="/images/scenes/scene-audio-dark.webp"
                alt="WiWU Audio — Wireless Headphones and Earbuds"
                style={{ width: "100%", aspectRatio: "16 / 10", objectFit: "cover" }}
              />
            </div>

            <div>
              <div className="ww-eyebrow" style={{ color: "var(--electric-blue)", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Headphones size={14} /> AUDIO COLLECTION
              </div>
              <h2 className="ww-display" style={{ fontSize: "clamp(30px, 3.8vw, 46px)", margin: "8px 0 12px" }}>
                Цэвэр дуугаралт, орчин үеийн хийц
              </h2>
              <p style={{ fontSize: 15, color: "var(--titanium)", margin: "0 0 24px", lineHeight: 1.7 }}>
                Өдөр тутмын хөгжим, дуудлага, контент бичлэгт зориулсан WiWU чихэвч, чанга яригч болон микрофонууд.
              </p>
              <Link href="/products?category=audio" className="ww-btn ww-btn-primary">
                Аудио бүтээгдэхүүн үзэх <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          {audioPicks.length > 0 && (
            <div className="ww-grid-3">
              {audioPicks.map((p) => (
                <ProductCard key={p.id} product={p} darkSurface />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. BESTSELLERS & PROMOTIONS */}
      <section className="ww-section" style={{ background: "#ffffff" }}>
        <div className="ww-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
            <div>
              <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>BESTSELLERS & OFFERS</div>
              <h2 className="ww-display" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", margin: "6px 0 0" }}>
                Хамгийн эрэлттэй болон хямдралтай сонголтууд
              </h2>
            </div>
            <Link href="/products?sort=popular" className="ww-btn ww-btn-dark" style={{ minHeight: 38, padding: "7px 16px" }}>
              Бүх бүтээгдэхүүн ({CATALOG.stats.totalProducts}) <ArrowRight size={14} />
            </Link>
          </div>

          <div className="ww-grid-4">
            {[...bestsellers, ...saleProducts].slice(0, 8).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 10. WARRANTY & OFFICIAL DISTRIBUTOR TRUST SECTION */}
      <section className="ww-section" style={{ background: "var(--cool-gray)", borderTop: "1px solid var(--border-subtle)" }}>
        <div className="ww-container">
          <div style={{ maxWidth: 660, marginBottom: 30 }}>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>OFFICIAL DISTRIBUTOR · БЭСТ БИЗНЕС ХХК</div>
            <h2 className="ww-display" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", margin: "8px 0 8px" }}>
              Албан ёсны баталгаа ба найдвартай үйлчилгээ
            </h2>
            <p style={{ margin: 0, fontSize: 15, color: "var(--ink-muted)" }}>
              &ldquo;Алимны хальс&rdquo; дэлгүүр нь Хонг Конгийн WiWU брэндийн Монгол дахь албан ёсны борлуулагч.
            </p>
          </div>

          <div className="ww-grid-4">
            <div className="ww-card" style={{ padding: 22 }}>
              <ShieldCheck size={24} style={{ color: "var(--emerald)", marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>6 сарын баталгаа</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-muted)", lineHeight: 1.6 }}>
                Албан ёсны дистрибьютерийн 6 сарын баталгаат засвар, солилтын үйлчилгээ.
              </p>
            </div>

            <div className="ww-card" style={{ padding: 22 }}>
              <Truck size={24} style={{ color: "var(--electric-blue)", marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>199,000₮+ Үнэгүй хүргэлт</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-muted)", lineHeight: 1.6 }}>
                Монгол шуудан ХХК-аар 24–48 цагийн дотор хүргэнэ (Ням гарагт хүргэлтгүй). 199,000₮-өөс доош хүргэлт 9,000₮.
              </p>
            </div>

            <div className="ww-card" style={{ padding: 22 }}>
              <MapPin size={24} style={{ color: "var(--electric-blue)", marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Улаанбаатарт 3 салбар</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-muted)", lineHeight: 1.6 }}>
                Компьютер Ланд 110 тоот, Тэди төв 36 тоот, Мишээл Venice Mall G42 тоот.
              </p>
            </div>

            <div className="ww-card" style={{ padding: 22 }}>
              <Phone size={24} style={{ color: "var(--electric-blue)", marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Хэрэглэгчийн дэмжлэг</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-muted)", lineHeight: 1.6 }}>
                Лавлах утас: <strong>{CATALOG.shop.phone}</strong> · Салбар дээр StorePay, Lend, Pocket, Sono хуваан төлөх боломжтой.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
