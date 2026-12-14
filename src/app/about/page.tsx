import React from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { CATALOG } from "@/lib/catalog";

export default function AboutPage() {
  return (
    <div style={{ padding: "36px 0 84px" }}>
      <div className="ww-container">
        <div style={{ maxWidth: 780, marginBottom: 36 }}>
          <span className="ww-eyebrow">Бидний тухай · Албан ёсны дистрибьютер</span>
          <h1 className="ww-display" style={{ fontSize: "clamp(2rem, 4vw, 3.2rem)", margin: "8px 0 14px", lineHeight: 1.08 }}>
            WIWU Mongolia — {CATALOG.shop.distributor}
          </h1>
          <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-muted)", margin: 0 }}>
            {CATALOG.shop.about}
          </p>
        </div>

        <div className="ww-grid-2" style={{ gap: 24, alignItems: "stretch", marginBottom: 42 }}>
          <div className="ww-card" style={{ padding: 28, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 20 }}>
            <div>
              <span className="ww-eyebrow">Албан ёсны баталгаа</span>
              <h2 className="ww-display" style={{ fontSize: 26, margin: "8px 0 12px" }}>
                Оригинал бүтээгдэхүүн, 6 сарын баталгаа
              </h2>
              <p style={{ fontSize: 14.5, lineHeight: 1.7, color: "var(--ink-muted)", margin: 0 }}>
                Бид Хонг Конгийн WiWU брэндийн Монгол дахь албан ёсны дистрибьютер тул бүх бүтээгдэхүүн оригинал савлагаа, үйлдвэрийн баталгаатай худалдаалагддаг.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
              <div style={{ padding: 14, borderRadius: 12, background: "var(--soft-white)" }}>
                <div className="ww-display" style={{ fontSize: 24, fontWeight: 700, color: "var(--electric-blue)" }}>
                  {CATALOG.stats.totalProducts}
                </div>
                <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>Нийт каталогийн бүтээгдэхүүн</div>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: "var(--soft-white)" }}>
                <div className="ww-display" style={{ fontSize: 24, fontWeight: 700, color: "var(--emerald)" }}>
                  6 сар
                </div>
                <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>Албан ёсны баталгаат хугацаа</div>
              </div>
            </div>
          </div>

          <div
            style={{
              borderRadius: 16,
              overflow: "hidden",
              background: "var(--midnight-navy)",
              color: "#ffffff",
              padding: 28,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 20,
            }}
          >
            <div>
              <span className="ww-eyebrow" style={{ color: "#93c5fd" }}>Холбоо барих</span>
              <h2 className="ww-display" style={{ fontSize: 26, margin: "8px 0 16px", color: "#ffffff" }}>
                Харилцагчийн үйлчилгээ
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 14.5 }}>
                <a href={`tel:${CATALOG.shop.phone}`} style={{ display: "inline-flex", alignItems: "center", gap: 10, color: "#ffffff" }}>
                  <Phone size={16} style={{ color: "#93c5fd" }} /> {CATALOG.shop.phone}
                </a>
                <a href={`mailto:${CATALOG.shop.email}`} style={{ display: "inline-flex", alignItems: "center", gap: 10, color: "#ffffff" }}>
                  <Mail size={16} style={{ color: "#93c5fd" }} /> {CATALOG.shop.email}
                </a>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 10, color: "var(--titanium)" }}>
                  <ShieldCheck size={16} style={{ color: "#22c55e" }} /> {CATALOG.shop.distributor}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a
                href={CATALOG.shop.facebook}
                target="_blank"
                rel="noreferrer"
                className="ww-btn ww-btn-outline-light"
                style={{ padding: "10px 18px", fontSize: 12.5 }}
              >
                Facebook
              </a>
              <a
                href={CATALOG.shop.instagram}
                target="_blank"
                rel="noreferrer"
                className="ww-btn ww-btn-outline-light"
                style={{ padding: "10px 18px", fontSize: 12.5 }}
              >
                Instagram
              </a>
            </div>
          </div>
        </div>

        <div>
          <span className="ww-eyebrow">Салбар дэлгүүрүүд</span>
          <h2 className="ww-display" style={{ fontSize: 28, margin: "6px 0 20px" }}>
            Улаанбаатар хот дахь 3 салбар
          </h2>
          <div className="ww-grid-3">
            {CATALOG.shop.branches.map((branch, idx) => (
              <div key={branch.id} className="ww-card" style={{ padding: 22 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--electric-blue)", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  <MapPin size={14} /> Салбар 0{idx + 1}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, margin: "8px 0 6px" }}>{branch.name}</h3>
                <p style={{ fontSize: 14, color: "var(--ink-muted)", margin: 0, lineHeight: 1.6 }}>
                  {branch.address}
                </p>
              </div>
            ))}
          </div>

          {CATALOG.shop.location && (
            <div className="ww-card" style={{ marginTop: 24, overflow: "hidden" }}>
              <div
                style={{
                  padding: "18px 22px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  borderBottom: "1px solid var(--border-subtle)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>Байршил газрын зураг дээр</div>
                  <div style={{ fontSize: 13, color: "var(--ink-muted)", marginTop: 2 }}>
                    Координат: {CATALOG.shop.location.lat.toFixed(6)}, {CATALOG.shop.location.lng.toFixed(6)}
                  </div>
                </div>
                <a
                  href={CATALOG.shop.location.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ww-btn ww-btn-outline"
                  style={{ minHeight: 38, padding: "8px 14px", fontSize: 12.5 }}
                >
                  Google Maps дээр нээх <ExternalLink size={13} />
                </a>
              </div>
              <iframe
                title="WiWU Mongolia дэлгүүрийн байршил"
                src={CATALOG.shop.location.embedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                style={{ width: "100%", height: 360, border: 0, display: "block" }}
              />
            </div>
          )}
        </div>

        <div style={{ marginTop: 40, display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/products" className="ww-btn ww-btn-primary">
            Бүх бүтээгдэхүүн үзэх <ArrowRight size={15} />
          </Link>
          <Link href="/delivery" className="ww-btn ww-btn-outline">
            Хүргэлтийн нөхцөл
          </Link>
          <Link href="/faq" className="ww-btn ww-btn-outline">
            Түгээмэл асуултууд
          </Link>
        </div>
      </div>
    </div>
  );
}
