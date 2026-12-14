"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Package } from "lucide-react";
import { formatMnt } from "@/lib/catalog";
import { ORDER_STATUS_META } from "@/lib/order-engine";
import { useStore } from "@/lib/store-context";
import type { OrderStatusKey, WiwuOrder } from "@/lib/types";
import { QPayPanel } from "@/components/QPayPanel";
import { ReceiptView } from "@/components/ReceiptView";

const TRACK_STEPS: OrderStatusKey[] = [
  "pending_payment",
  "paid",
  "confirmed",
  "preparing",
  "registered_delivery",
  "dispatched",
  "delivered",
];

function OrdersContent() {
  const searchParams = useSearchParams();
  const requestedOrder = searchParams.get("order");
  const { orders } = useStore();
  const [serverOrders, setServerOrders] = useState<WiwuOrder[]>([]);

  useEffect(() => {
    fetch("/api/orders")
      .then((res) => res.json())
      .then((data: { ok?: boolean; orders?: WiwuOrder[] }) => {
        if (data.ok && Array.isArray(data.orders)) {
          setServerOrders(data.orders);
        }
      })
      .catch(() => {
        // local orders fallback
      });
  }, []);

  const mergedOrders = React.useMemo(() => {
    const byNum = new Map<string, WiwuOrder>();
    for (const o of orders) byNum.set(o.orderNumber, o);
    for (const o of serverOrders) byNum.set(o.orderNumber, o);
    return Array.from(byNum.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, serverOrders]);

  const activeOrder = requestedOrder
    ? mergedOrders.find((o) => o.orderNumber === requestedOrder) || mergedOrders[0]
    : mergedOrders[0];

  if (mergedOrders.length === 0) {
    return (
      <div className="ww-card" style={{ padding: "64px 24px", textAlign: "center" }}>
        <Package size={44} strokeWidth={1.3} style={{ color: "var(--titanium)", marginBottom: 14 }} />
        <h2 className="ww-display" style={{ fontSize: 26, margin: "0 0 8px" }}>
          Одоогоор бүртгэлтэй захиалга алга байна
        </h2>
        <p style={{ color: "var(--ink-muted)", fontSize: 14.5, maxWidth: 440, margin: "0 auto 22px" }}>
          Захиалга хийсний дараа төлөв, QPay нэхэмжлэх болон eBarimt баримтаа эндээс шууд хянана.
        </p>
        <Link href="/products" className="ww-btn ww-btn-primary">
          Бүтээгдэхүүн үзэх <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      {activeOrder && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="ww-card" data-testid="order-confirmation-card" style={{ padding: 26 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, marginBottom: 20 }}>
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--emerald)", fontWeight: 700, fontSize: 13 }}>
                  <CheckCircle2 size={16} /> Захиалга амжилттай бүртгэгдлээ
                </div>
                <h2 className="ww-display" data-testid="order-number-heading" style={{ fontSize: 28, margin: "6px 0 4px" }}>
                  #{activeOrder.orderNumber}
                </h2>
                <div style={{ fontSize: 13.5, color: "var(--ink-muted)" }}>
                  {activeOrder.customer.name} · {activeOrder.customer.phone} · {activeOrder.customer.district}, {activeOrder.customer.address}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="ww-badge ww-badge-blue" data-testid="order-status-badge">
                  {ORDER_STATUS_META[activeOrder.status].label}
                </span>
                <div className="ww-display" style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>
                  {formatMnt(activeOrder.total)}
                </div>
              </div>
            </div>

            {/* 7-step progress (plus cancelled state) */}
            {activeOrder.status === "cancelled" ? (
              <div style={{ padding: 14, borderRadius: 12, background: "rgba(220, 38, 38, 0.08)", color: "#b91c1c", fontWeight: 600, fontSize: 14 }}>
                Энэ захиалга цуцлагдсан байна.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8 }}>
                {TRACK_STEPS.map((st, idx) => {
                  const currentStep = ORDER_STATUS_META[activeOrder.status].step;
                  const meta = ORDER_STATUS_META[st];
                  const reached = currentStep >= meta.step;
                  return (
                    <div
                      key={st}
                      style={{
                        padding: "10px 10px",
                        borderRadius: 10,
                        border: reached ? "1px solid var(--electric-blue)" : "1px solid var(--border-subtle)",
                        background: reached ? "rgba(57, 121, 232, 0.08)" : "var(--soft-white)",
                      }}
                    >
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: reached ? "var(--electric-blue)" : "var(--ink-muted)" }}>
                        0{idx + 1}
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, marginTop: 3, color: reached ? "var(--deep-graphite)" : "var(--ink-muted)" }}>
                        {meta.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {activeOrder.paymentMethod === "qpay" && (
            <QPayPanel
              orderNumber={activeOrder.orderNumber}
              amount={activeOrder.total}
              qpay={activeOrder.qpay}
            />
          )}

          <ReceiptView order={activeOrder} />
        </div>
      )}

      {mergedOrders.length > 1 && (
        <div>
          <h3 className="ww-display" style={{ fontSize: 20, margin: "8px 0 14px" }}>
            Өмнөх захиалгууд ({mergedOrders.length})
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {mergedOrders.map((o) => (
              <Link
                key={o.orderNumber}
                href={`/orders?order=${encodeURIComponent(o.orderNumber)}`}
                className="ww-card"
                style={{
                  padding: "14px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div>
                  <strong>#{o.orderNumber}</strong>
                  <span style={{ marginLeft: 10, fontSize: 13, color: "var(--ink-muted)" }}>
                    {o.items.reduce((s, i) => s + i.quantity, 0)} ш бүтээгдэхүүн
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span className="ww-badge ww-badge-blue">{ORDER_STATUS_META[o.status].label}</span>
                  <strong>{formatMnt(o.total)}</strong>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <div style={{ padding: "36px 0 84px" }}>
      <div className="ww-container" style={{ maxWidth: 980 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
          <div>
            <span className="ww-eyebrow">Захиалгын хяналт · 8 төлөв</span>
            <h1 className="ww-display" style={{ fontSize: "clamp(1.85rem, 3.4vw, 2.75rem)", margin: "6px 0 0" }}>
              Миний захиалгууд
            </h1>
          </div>
          <Link href="/admin" style={{ fontSize: 13, fontWeight: 700, color: "var(--electric-blue)" }}>
            Админ удирдлага →
          </Link>
        </div>

        <Suspense fallback={<div className="ww-card" style={{ padding: 32 }}>Уншиж байна...</div>}>
          <OrdersContent />
        </Suspense>
      </div>
    </div>
  );
}
