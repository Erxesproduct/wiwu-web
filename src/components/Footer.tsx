import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { CATALOG } from "@/lib/catalog";

export function Footer() {
  return (
    <footer className="ww-footer">
      <div className="ww-container">
        <div className="ww-footer-grid">
          <div>
            <div className="ww-display" style={{ fontSize: 28, fontWeight: 700, letterSpacing: "0.08em", color: "#ffffff" }}>
              WiWU <span style={{ fontSize: 13, fontWeight: 500, color: "var(--titanium)" }}>MONGOLIA</span>
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.7, color: "var(--titanium)", margin: "12px 0 18px", maxWidth: 340 }}>
              Хонг Конгийн WiWU технологийн дагалдах хэрэгслийн Монгол дахь албан ёсны борлуулагч —
              &ldquo;Алимны хальс&rdquo; дэлгүүр (Бэст Бизнес ХХК). Бүх бүтээгдэхүүн 6 сарын албан ёсны баталгаатай.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a
                href={CATALOG.shop.facebook}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.2)",
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                Facebook · Mongolianwiwu
              </a>
              <a
                href={CATALOG.shop.instagram}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.2)",
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                Instagram · @wiwu_mongolia
              </a>
            </div>
          </div>

          <div>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)", marginBottom: 14 }}>
              Ангилал
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 9, fontSize: 13.5, color: "var(--titanium)" }}>
              <li><Link href="/products?category=bag">Цүнх & Үүргэвч</Link></li>
              <li><Link href="/products?category=case">Кейс (iPhone, iPad, MacBook)</Link></li>
              <li><Link href="/products?category=power-cables">Цэнэглэгч, кабель & Hub</Link></li>
              <li><Link href="/products?category=audio">Аудио & Чихэвч</Link></li>
              <li><Link href="/products?category=mouse-keyboards">Mouse, Keyboard</Link></li>
              <li><Link href="/products?category=protector">Дэлгэцийн хамгаалалт</Link></li>
            </ul>
          </div>

          <div>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)", marginBottom: 14 }}>
              Тусламж & Мэдээлэл
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 9, fontSize: 13.5, color: "var(--titanium)" }}>
              <li><Link href="/about">WiWU Mongolia тухай</Link></li>
              <li><Link href="/delivery">Хүргэлтийн нөхцөл (Монгол шуудан)</Link></li>
              <li><Link href="/faq">Түгээмэл асуулт & Баталгаа (6 сар)</Link></li>
              <li><Link href="/orders">Захиалгын төлөв шалгах</Link></li>
              <li><Link href="/admin">Админ тохиргоо</Link></li>
            </ul>
          </div>

          <div>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)", marginBottom: 14 }}>
              3 Салбар & Холбоо барих
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13, color: "var(--titanium)" }}>
              <a href={`tel:${CATALOG.shop.phone}`} style={{ display: "flex", alignItems: "center", gap: 9, color: "#ffffff", fontWeight: 700 }}>
                <Phone size={14} style={{ color: "var(--electric-blue)" }} />
                <span>{CATALOG.shop.phone}</span>
              </a>
              <a href={`mailto:${CATALOG.shop.email}`} style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Mail size={14} style={{ color: "var(--electric-blue)" }} />
                <span>{CATALOG.shop.email}</span>
              </a>
              {CATALOG.shop.branches.map((br) => (
                <div key={br.id} style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                  <MapPin size={14} style={{ color: "var(--electric-blue)", flexShrink: 0, marginTop: 3 }} />
                  <span>{br.address}</span>
                </div>
              ))}
              {CATALOG.shop.location && (
                <a
                  href={CATALOG.shop.location.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    marginTop: 4,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    color: "#93c5fd",
                    fontWeight: 600,
                    fontSize: 12.5,
                  }}
                >
                  <MapPin size={13} />
                  <span>Google Maps дээр байршил харах →</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div
          style={{
            paddingTop: 20,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            fontSize: 12.5,
            color: "rgba(185, 192, 200, 0.68)",
          }}
        >
          <span>© {new Date().getFullYear()} WiWU Mongolia · Бэст Бизнес ХХК (&ldquo;Алимны хальс&rdquo;)</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <ShieldCheck size={14} style={{ color: "var(--emerald)" }} />
            6 сарын албан ёсны баталгаа · 199,000₮+ үнэгүй хүргэлт
          </span>
        </div>
      </div>
    </footer>
  );
}
