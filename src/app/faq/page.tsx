import React from "react";
import Link from "next/link";
import { ArrowRight, HelpCircle, Info } from "lucide-react";
import { CATALOG } from "@/lib/catalog";

export default function FaqPage() {
  return (
    <div style={{ padding: "36px 0 84px" }}>
      <div className="ww-container" style={{ maxWidth: 920 }}>
        <div style={{ marginBottom: 32 }}>
          <span className="ww-eyebrow">Түгээмэл асуулт, хариулт</span>
          <h1 className="ww-display" style={{ fontSize: "clamp(1.9rem, 3.6vw, 2.9rem)", margin: "6px 0 10px" }}>
            Хүргэлт, баталгаа, төлбөрийн мэдээлэл
          </h1>
          <p style={{ color: "var(--ink-muted)", fontSize: 15, margin: 0 }}>
            Албан ёсны wiwu.mn дээр нийтлэгдсэн бодит асуулт, хариултууд.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {CATALOG.faqs.map((faq) => (
            <details
              key={faq.id}
              open={faq.id === 1}
              className="ww-card"
              style={{ padding: "20px 22px" }}
            >
              <summary
                style={{
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: 16,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  listStyle: "none",
                }}
              >
                <HelpCircle size={18} style={{ color: "var(--electric-blue)", flexShrink: 0 }} />
                <span>{faq.question}</span>
              </summary>
              <p
                style={{
                  margin: "12px 0 0 28px",
                  fontSize: 14.5,
                  lineHeight: 1.75,
                  color: "var(--ink-muted)",
                  whiteSpace: "pre-line",
                }}
              >
                {faq.answer}
              </p>
            </details>
          ))}
        </div>

        <div
          className="ww-card"
          style={{
            marginTop: 28,
            padding: 22,
            background: "var(--soft-white)",
            display: "flex",
            gap: 14,
            alignItems: "flex-start",
          }}
        >
          <Info size={20} style={{ color: "var(--electric-blue)", flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13.5, lineHeight: 1.65, color: "var(--ink-muted)" }}>
            <strong style={{ color: "var(--deep-graphite)", display: "block", marginBottom: 4 }}>
              Онлайн төлбөр ба салбар дээрх хуваан төлөлтийн ялгаа
            </strong>
            Вэбсайтын онлайн захиалгад QPay, дансаар шилжүүлэх эсвэл салбараас авах үед төлөх сонголтууд ашиглагдана. StorePay, Lend, TUS, OMNI, Pocket, Sono зэрэг хуваан төлөх боломжууд нь салбар дэлгүүр дээр эсвэл тусдаа зөвшөөрлөөр олгогддог тул онлайн checkout дотор автоматаар холбогдоогүй болно.
          </div>
        </div>

        <div style={{ marginTop: 30, display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/products" className="ww-btn ww-btn-primary">
            Бүтээгдэхүүн үзэх <ArrowRight size={15} />
          </Link>
          <Link href="/delivery" className="ww-btn ww-btn-outline">
            Хүргэлтийн дэлгэрэнгүй нөхцөл
          </Link>
        </div>
      </div>
    </div>
  );
}
