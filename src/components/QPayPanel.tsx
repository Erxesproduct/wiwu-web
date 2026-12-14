"use client";

import React from "react";
import { AlertCircle, CheckCircle2, ExternalLink, QrCode } from "lucide-react";
import { formatMnt } from "@/lib/catalog";
import type { OrderQPayInfo } from "@/lib/types";

interface QPayPanelProps {
  orderNumber: string;
  amount: number;
  qpay?: OrderQPayInfo;
}

export function QPayPanel({ orderNumber, amount, qpay }: QPayPanelProps) {
  const mode = qpay?.mode || "pending_config";

  if (qpay?.paid) {
    return (
      <div
        className="ww-card"
        style={{
          padding: 20,
          borderColor: "rgba(25, 182, 108, 0.4)",
          background: "rgba(25, 182, 108, 0.06)",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <CheckCircle2 size={22} style={{ color: "var(--emerald)", flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>QPay төлбөр баталгаажлаа</div>
          <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
            Захиалга #{orderNumber} · {formatMnt(amount)}
          </div>
        </div>
      </div>
    );
  }

  if (mode === "pending_config" || !qpay?.qrImage) {
    return (
      <div className="ww-card" style={{ padding: 20, background: "var(--soft-white)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <AlertCircle size={20} style={{ color: "var(--electric-blue)", flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13.5, lineHeight: 1.65 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: "var(--deep-graphite)", marginBottom: 4 }}>
              QPay нэхэмжлэх — Тохиргоо хүлээгдэж байна
            </div>
            <p style={{ margin: "0 0 8px", color: "var(--ink-muted)" }}>
              Энэ орчинд QPay v2 мерчантын түлхүүр (`QPAY_USERNAME`, `QPAY_PASSWORD`, `QPAY_INVOICE_CODE`) хараахан тохируулагдаагүй тул бодит QR код үүсгэгдээгүй байна. Захиалга <strong>#{orderNumber}</strong> ({formatMnt(amount)}) нь төлбөр хүлээгдэж буй төлөвтэй бүртгэгдсэн.
            </p>
            <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
              Админ тохиргооны зам: <code>erxes Admin → Settings → Payments → QPay</code>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ww-card" style={{ padding: 22 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 15.5 }}>
          <QrCode size={18} style={{ color: "var(--electric-blue)" }} />
          QPay төлбөр ({mode === "sandbox" ? "Туршилтын орчин" : "Бодит орчин"})
        </div>
        <strong className="ww-display" style={{ fontSize: 18 }}>
          {formatMnt(amount)}
        </strong>
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <img
          src={qpay.qrImage}
          alt={`QPay QR захиалга ${orderNumber}`}
          style={{ width: 210, height: 210, borderRadius: 12, border: "1px solid var(--border-subtle)" }}
        />
        {qpay.urls && qpay.urls.length > 0 && (
          <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))", gap: 8 }}>
            {qpay.urls.slice(0, 8).map((bank) => (
              <a
                key={bank.name}
                href={bank.link}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                  padding: "8px 10px",
                  borderRadius: 10,
                  border: "1px solid var(--border-strong)",
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{bank.name}</span>
                <ExternalLink size={12} style={{ flexShrink: 0 }} />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
