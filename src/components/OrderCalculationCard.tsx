"use client";

import React from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { formatMnt } from "@/lib/catalog";

export interface CalculationLineItem {
  key: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

interface OrderCalculationCardProps {
  title?: string;
  items: CalculationLineItem[];
  subtotal: number;
  discountAmount?: number;
  deliveryFee: number;
  freeThreshold: number;
  isPickup?: boolean;
  serverVerified?: boolean;
  footerSlot?: React.ReactNode;
}

export function OrderCalculationCard({
  title = "Захиалгын тооцоо",
  items,
  subtotal,
  discountAmount = 0,
  deliveryFee,
  freeThreshold,
  isPickup = false,
  serverVerified = false,
  footerSlot,
}: OrderCalculationCardProps) {
  const safeSubtotal = Math.max(0, Math.round(subtotal));
  const safeDiscount = Math.max(0, Math.min(safeSubtotal, Math.round(discountAmount)));
  const safeDelivery = isPickup ? 0 : Math.max(0, Math.round(deliveryFee));
  const total = Math.max(0, safeSubtotal - safeDiscount + safeDelivery);

  const remainingForFree = Math.max(0, freeThreshold - safeSubtotal);
  const progressPct =
    freeThreshold > 0 ? Math.min(100, Math.round((safeSubtotal / freeThreshold) * 100)) : 100;
  const isFree = isPickup || safeDelivery === 0;

  return (
    <div className="ww-calc-card" data-testid="order-calculation-card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#ffffff" }}>{title}</h2>
        {serverVerified && (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 11.5,
              fontWeight: 600,
              color: "#22c55e",
            }}
          >
            <ShieldCheck size={13} />
            Серверээр баталгаажсан
          </span>
        )}
      </div>

      {/* Line items (scrollable when many items so card never overflows viewport) */}
      {items.length > 0 && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            marginBottom: 14,
            maxHeight: 220,
            overflowY: "auto",
            paddingRight: 4,
          }}
        >
          {items.map((item) => (
            <div
              key={item.key}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: 12,
                fontSize: 13.5,
              }}
            >
              <span style={{ color: "rgba(247, 248, 250, 0.8)", minWidth: 0 }}>
                {item.name}{" "}
                <span style={{ color: "var(--titanium)", whiteSpace: "nowrap" }}>
                  × {item.quantity}
                </span>
              </span>
              <strong style={{ color: "#ffffff", whiteSpace: "nowrap" }}>
                {formatMnt(item.unitPrice * item.quantity)}
              </strong>
            </div>
          ))}
        </div>
      )}

      {/* Breakdown rows */}
      <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <span style={{ color: "var(--titanium)" }}>Барааны дүн</span>
          <strong data-testid="calc-subtotal">{formatMnt(safeSubtotal)}</strong>
        </div>

        {safeDiscount > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <span style={{ color: "var(--titanium)" }}>Хөнгөлөлт</span>
            <strong style={{ color: "#22c55e" }}>-{formatMnt(safeDiscount)}</strong>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <span style={{ color: "var(--titanium)" }}>
            {isPickup ? "Салбараас авах" : "Хүргэлт"}
          </span>
          <strong
            data-testid="calc-delivery"
            style={{ color: isFree ? "#22c55e" : "#ffffff" }}
          >
            {isFree ? "Үнэгүй (0₮)" : formatMnt(safeDelivery)}
          </strong>
        </div>
      </div>

      {/* Total */}
      <div
        style={{
          marginTop: 16,
          paddingTop: 16,
          borderTop: "1px solid rgba(255, 255, 255, 0.12)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 12,
        }}
      >
        <span style={{ fontSize: 15.5, fontWeight: 700, color: "#ffffff" }}>Нийт төлөх дүн</span>
        <strong
          data-testid="calc-total"
          className="ww-display"
          style={{ fontSize: 26, fontWeight: 700, color: "#ffffff", whiteSpace: "nowrap" }}
        >
          {formatMnt(total)}
        </strong>
      </div>

      {/* Free Delivery Progress Bar */}
      {!isPickup && (
        <div className="ww-calc-progress-box">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, fontSize: 13 }}>
            <span style={{ fontWeight: 700, color: "#ffffff" }}>
              {remainingForFree === 0 && safeSubtotal > 0
                ? "Үнэгүй хүргэлт нээгдлээ"
                : "Үнэгүй хүргэлт авахад"}
            </span>
            <strong
              data-testid="calc-free-remaining"
              style={{ color: "#22c55e", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              {remainingForFree === 0 && safeSubtotal > 0 ? (
                <>
                  <CheckCircle2 size={14} /> 0₮ (Үнэгүй)
                </>
              ) : (
                `${formatMnt(remainingForFree)} дутуу`
              )}
            </strong>
          </div>

          <div className="ww-calc-bar-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="ww-calc-bar-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <div style={{ fontSize: 12, color: "var(--titanium)" }}>
            {formatMnt(freeThreshold)}-өөс дээш худалдан авалтад үнэгүй хүргэнэ.
          </div>
        </div>
      )}

      <div style={{ marginTop: 14, fontSize: 11.5, color: "rgba(185, 192, 200, 0.72)", lineHeight: 1.5 }}>
        Захиалга баталгаажуулах үед серверийн үнэ болон хүргэлтийн нөхцөлөөр дахин баталгаажна.
      </div>

      {footerSlot && <div style={{ marginTop: 16 }}>{footerSlot}</div>}
    </div>
  );
}
