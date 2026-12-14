"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Printer } from "lucide-react";
import { CATALOG, formatMnt } from "@/lib/catalog";
import type { WiwuOrder } from "@/lib/types";

interface ReceiptViewProps {
  order: WiwuOrder;
}

export function ReceiptView({ order }: ReceiptViewProps) {
  const isIssued = order.ebarimt.receiptStatus === "issued" || order.ebarimt.receiptStatus === "issued_sandbox";

  return (
    <div className="ww-card" data-testid="receipt-view" style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
          paddingBottom: 16,
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div>
          <span className="ww-eyebrow">Захиалгын баримт</span>
          <h3 className="ww-display" style={{ fontSize: 22, margin: "4px 0 2px" }}>
            #{order.orderNumber}
          </h3>
          <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
            {CATALOG.shop.distributor} · Утас: {CATALOG.shop.phone}
          </div>
        </div>

        <button
          type="button"
          className="ww-btn ww-btn-outline"
          style={{ padding: "8px 14px", fontSize: 12.5 }}
          onClick={() => window.print()}
        >
          <Printer size={14} /> Хэвлэх
        </button>
      </div>

      {/* Line items */}
      <div style={{ padding: "16px 0", borderBottom: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", gap: 8 }}>
        {order.items.map((item) => (
          <div
            key={`${item.productId}-${item.variantId || "default"}`}
            style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13.5 }}
          >
            <span>
              {item.name} {item.variantName ? `(${item.variantName}) ` : ""}× {item.quantity}
            </span>
            <strong>{formatMnt(item.price * item.quantity)}</strong>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div style={{ padding: "14px 0", borderBottom: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", gap: 6, fontSize: 13.5 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "var(--ink-muted)" }}>Барааны дүн</span>
          <strong>{formatMnt(order.subtotal)}</strong>
        </div>
        {order.discountAmount > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "var(--ink-muted)" }}>Хөнгөлөлт</span>
            <strong style={{ color: "var(--emerald)" }}>-{formatMnt(order.discountAmount)}</strong>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "var(--ink-muted)" }}>Хүргэлт ({order.deliveryLabel})</span>
          <strong>{order.deliveryFee === 0 ? "Үнэгүй (0₮)" : formatMnt(order.deliveryFee)}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, paddingTop: 6 }}>
          <strong>Нийт төлөх дүн</strong>
          <strong className="ww-display">{formatMnt(order.total)}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--ink-muted)" }}>
          <span>НӨАТ-гүй дүн: {formatMnt(order.ebarimt.netAmount)}</span>
          <span>НӨАТ (10%): {formatMnt(order.ebarimt.vatAmount)}</span>
        </div>
      </div>

      {/* eBarimt Status */}
      <div
        style={{
          marginTop: 16,
          padding: 14,
          borderRadius: 12,
          background: isIssued ? "rgba(25, 182, 108, 0.08)" : "var(--soft-white)",
          display: "flex",
          alignItems: "flex-start",
          gap: 10,
          fontSize: 13,
        }}
      >
        {isIssued ? (
          <CheckCircle2 size={18} style={{ color: "var(--emerald)", flexShrink: 0, marginTop: 1 }} />
        ) : (
          <AlertCircle size={18} style={{ color: "var(--electric-blue)", flexShrink: 0, marginTop: 1 }} />
        )}
        <div>
          <div style={{ fontWeight: 700, marginBottom: 3 }}>
            eBarimt ({order.ebarimt.recipientType === "organization" ? `Байгууллага · ТИН ${order.ebarimt.organizationTin}` : "Хувь хүн"})
          </div>
          {isIssued ? (
            <div style={{ color: "var(--ink-muted)" }}>
              Баримт олгогдсон · ДДТД: <code>{order.ebarimt.ddtd}</code>
            </div>
          ) : (
            <div style={{ color: "var(--ink-muted)", lineHeight: 1.55 }}>
              PosAPI 3.0 холболт тохируулагдаагүй тул албан ёсны татварын ДДТД хараахан үүсээгүй байна. Төлбөр баталгаажиж PosAPI холбогдсоны дараа eBarimt автоматаар илгээгдэнэ.
              <div style={{ fontSize: 11.5, marginTop: 4 }}>
                Админ зам: <code>erxes Admin → Settings → eBarimt (PosAPI 3.0)</code>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
