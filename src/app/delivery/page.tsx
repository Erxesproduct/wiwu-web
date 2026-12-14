import React from "react";
import Link from "next/link";
import { ArrowRight, Clock, ExternalLink, MapPin, Phone, ShieldCheck, Truck } from "lucide-react";
import { CATALOG, formatMnt } from "@/lib/catalog";
import { getDeliverySettings, UB_DISTRICTS } from "@/lib/order-engine";

export const dynamic = "force-dynamic";

export default function DeliveryPage() {
  const settings = getDeliverySettings();

  return (
    <div style={{ padding: "36px 0 84px" }}>
      <div className="ww-container">
        <div style={{ maxWidth: 760, marginBottom: 34 }}>
          <span className="ww-eyebrow">Хүргэлт ба баталгаа · Албан ёсны нөхцөл</span>
          <h1 className="ww-display" style={{ fontSize: "clamp(2rem, 3.8vw, 3rem)", margin: "8px 0 12px" }}>
            Хүргэлтийн нөхцөл ба бүсчлэл
          </h1>
          <p style={{ fontSize: 15.5, color: "var(--ink-muted)", margin: 0, lineHeight: 1.7 }}>
            WiWU Mongolia нь <strong>{settings.carrier}</strong>-тай хамтран Улаанбаатар хот даяар захиалгаа найдвартай хүргэдэг.
          </p>
        </div>

        <div className="ww-grid-3" style={{ marginBottom: 34 }}>
          <div className="ww-card" style={{ padding: 24 }}>
            <Truck size={22} style={{ color: "var(--electric-blue)", marginBottom: 10 }} />
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: "0 0 8px" }}>Хүргэлтийн төлбөр</h2>
            <p style={{ fontSize: 14, color: "var(--ink-muted)", lineHeight: 1.65, margin: 0 }}>
              <strong>{formatMnt(settings.freeThreshold)}</strong>-өөс доош захиалгад{" "}
              <strong>{formatMnt(settings.standardFee)}</strong>, харин{" "}
              <strong>{formatMnt(settings.freeThreshold)}</strong> болон түүнээс дээш захиалгад{" "}
              <strong style={{ color: "var(--emerald)" }}>ҮНЭГҮЙ</strong> хүргэнэ.
            </p>
          </div>

          <div className="ww-card" style={{ padding: 24 }}>
            <Clock size={22} style={{ color: "var(--electric-blue)", marginBottom: 10 }} />
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: "0 0 8px" }}>Хүргэлтийн хуваарь</h2>
            <p style={{ fontSize: 14, color: "var(--ink-muted)", lineHeight: 1.65, margin: 0 }}>
              Оройн <strong>{settings.cutoffHour}</strong> цагаас өмнө баталгаажсан захиалга маргааш өдрийн{" "}
              <strong>11:00</strong> цагаас эхлэн хүргэлтэд гарч <strong>24–48 цагийн</strong> дотор хүрнэ.{" "}
              <strong>Ням гарагт хүргэлт хийгдэхгүй.</strong>
            </p>
          </div>

          <div className="ww-card" style={{ padding: 24 }}>
            <ShieldCheck size={22} style={{ color: "var(--emerald)", marginBottom: 10 }} />
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: "0 0 8px" }}>Цуцлалт ба баталгаа</h2>
            <p style={{ fontSize: 14, color: "var(--ink-muted)", lineHeight: 1.65, margin: 0 }}>
              Хүргэлт гарсны дараа захиалгаа цуцалбал хүргэлтийн төлбөр ({formatMnt(settings.standardFee)}) буцаан олгогдохгүй. Бүх бүтээгдэхүүн <strong>6 сарын</strong> албан ёсны баталгаатай.
            </p>
          </div>
        </div>

        <div className="ww-grid-2" style={{ gap: 24, marginBottom: 34 }}>
          <div className="ww-card" style={{ padding: 24 }}>
            <span className="ww-eyebrow">Хүргэлтийн бүс</span>
            <h2 className="ww-display" style={{ fontSize: 22, margin: "6px 0 14px" }}>
              Улаанбаатар хотын дүүргүүд
            </h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {UB_DISTRICTS.map((d) => (
                <span key={d} className="ww-badge ww-badge-dark">
                  {d}
                </span>
              ))}
            </div>
            <p style={{ fontSize: 13.5, color: "var(--ink-muted)", marginTop: 14, marginBottom: 0, lineHeight: 1.6 }}>
              Тодорхой цаг зааж хүргэх боломжгүй бөгөөд хүргэлтийн ажилтан очихоосоо өмнө таны утас руу холбогдоно.
            </p>
          </div>

          <div className="ww-card" style={{ padding: 24 }}>
            <span className="ww-eyebrow">Салбараас авах (Үнэгүй)</span>
            <h2 className="ww-display" style={{ fontSize: 22, margin: "6px 0 14px" }}>
              3 салбар дэлгүүр
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {CATALOG.shop.branches.map((b) => (
                <div key={b.id} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <MapPin size={16} style={{ color: "var(--electric-blue)", flexShrink: 0, marginTop: 3 }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{b.name}</div>
                    <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>{b.address}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <a href={`tel:${CATALOG.shop.phone}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 700, color: "var(--deep-graphite)" }}>
                <Phone size={14} style={{ color: "var(--electric-blue)" }} /> Лавлах: {CATALOG.shop.phone}
              </a>
              {CATALOG.shop.location && (
                <a
                  href={CATALOG.shop.location.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13, fontWeight: 700, color: "var(--electric-blue)" }}
                >
                  Google Maps <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/products" className="ww-btn ww-btn-primary">
            Бүтээгдэхүүн сонгох <ArrowRight size={15} />
          </Link>
          <Link href="/faq" className="ww-btn ww-btn-outline">
            Түгээмэл асуулт
          </Link>
        </div>
      </div>
    </div>
  );
}
