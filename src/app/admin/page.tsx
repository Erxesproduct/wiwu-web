"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Package, RefreshCw, Settings2, Truck } from "lucide-react";
import { CATALOG, formatMnt } from "@/lib/catalog";
import { ORDER_STATUS_FLOW, ORDER_STATUS_META } from "@/lib/order-engine";
import { useStore } from "@/lib/store-context";
import type { DeliverySettings, OrderStatusKey, WiwuOrder } from "@/lib/types";

export default function AdminPage() {
  const { deliverySettings, refreshDeliverySettings, orders: localOrders, updateOrderStatus } = useStore();
  const [feeDraft, setFeeDraft] = useState<string | null>(null);
  const [thresholdDraft, setThresholdDraft] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [serverOrders, setServerOrders] = useState<WiwuOrder[]>([]);

  const standardFee = feeDraft ?? String(deliverySettings.standardFee);
  const freeThreshold = thresholdDraft ?? String(deliverySettings.freeThreshold);

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders");
      const data = (await res.json()) as { ok?: boolean; orders?: WiwuOrder[] };
      if (data.ok && Array.isArray(data.orders)) {
        setServerOrders(data.orders);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/orders")
      .then((res) => res.json())
      .then((data: { ok?: boolean; orders?: WiwuOrder[] }) => {
        if (!cancelled && data.ok && Array.isArray(data.orders)) {
          setServerOrders(data.orders);
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const mergedOrders = React.useMemo(() => {
    const byNum = new Map<string, WiwuOrder>();
    for (const o of localOrders) byNum.set(o.orderNumber, o);
    for (const o of serverOrders) byNum.set(o.orderNumber, o);
    return Array.from(byNum.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [localOrders, serverOrders]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSavedNotice(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          standardFee: Number(standardFee),
          freeThreshold: Number(freeThreshold),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; settings?: DeliverySettings };
      if (data.ok) {
        setFeeDraft(null);
        setThresholdDraft(null);
        await refreshDeliverySettings();
        setSavedNotice("Хүргэлтийн тохиргоо амжилттай шинэчлэгдлээ.");
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleStatusChange = async (orderNumber: string, status: OrderStatusKey) => {
    updateOrderStatus(orderNumber, status, ORDER_STATUS_META[status].description);
    try {
      await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, status }),
      });
      await loadOrders();
    } catch {
      // local state already updated
    }
  };

  return (
    <div style={{ padding: "36px 0 84px" }}>
      <div className="ww-container">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 28 }}>
          <div>
            <span className="ww-eyebrow">WiWU Mongolia · Удирдлагын самбар</span>
            <h1 className="ww-display" style={{ fontSize: "clamp(1.85rem, 3.4vw, 2.7rem)", margin: "6px 0 0" }}>
              Захиалга ба хүргэлтийн тохиргоо
            </h1>
          </div>
          <button type="button" className="ww-btn ww-btn-outline" onClick={() => void loadOrders()}>
            <RefreshCw size={15} /> Шинэчлэх
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="ww-grid-4" style={{ marginBottom: 26 }}>
          <div className="ww-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Нийт бүтээгдэхүүн</div>
            <div className="ww-display" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
              {CATALOG.stats.totalProducts}
            </div>
          </div>
          <div className="ww-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Бэлэн байгаа</div>
            <div className="ww-display" style={{ fontSize: 28, fontWeight: 700, marginTop: 4, color: "var(--emerald)" }}>
              {CATALOG.stats.inStockProducts}
            </div>
          </div>
          <div className="ww-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Дууссан</div>
            <div className="ww-display" style={{ fontSize: 28, fontWeight: 700, marginTop: 4, color: "var(--ink-muted)" }}>
              {CATALOG.stats.soldOutProducts}
            </div>
          </div>
          <div className="ww-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Бүртгэгдсэн захиалга</div>
            <div className="ww-display" style={{ fontSize: 28, fontWeight: 700, marginTop: 4, color: "var(--electric-blue)" }}>
              {mergedOrders.length}
            </div>
          </div>
        </div>

        <div className="ww-checkout-grid" style={{ alignItems: "start" }}>
          {/* Orders Manager */}
          <div className="ww-card" style={{ padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
              <Package size={18} style={{ color: "var(--electric-blue)" }} />
              <h2 className="ww-display" style={{ fontSize: 20, margin: 0 }}>
                Захиалгын төлөв удирдах (8 шат)
              </h2>
            </div>

            {mergedOrders.length === 0 ? (
              <p style={{ color: "var(--ink-muted)", fontSize: 14, margin: 0 }}>
                Одоогоор бүртгэгдсэн захиалга алга байна. Вэбээр захиалга хиймэгц энд автоматаар харагдана.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {mergedOrders.map((order) => (
                  <div
                    key={order.orderNumber}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      border: "1px solid var(--border-subtle)",
                      background: "var(--soft-white)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                      <div>
                        <strong>#{order.orderNumber}</strong>
                        <span style={{ marginLeft: 10, fontSize: 13, color: "var(--ink-muted)" }}>
                          {order.customer.name} · {order.customer.phone}
                        </span>
                      </div>
                      <strong className="ww-display" style={{ fontSize: 16 }}>
                        {formatMnt(order.total)}
                      </strong>
                    </div>

                    <div style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                      <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                        {order.deliveryLabel} · Хүргэлт: {formatMnt(order.deliveryFee)}
                      </span>
                      <select
                        aria-label={`Захиалга ${order.orderNumber} төлөв`}
                        className="ww-select"
                        style={{ maxWidth: 240 }}
                        value={order.status}
                        onChange={(e) => void handleStatusChange(order.orderNumber, e.target.value as OrderStatusKey)}
                      >
                        {ORDER_STATUS_FLOW.map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Configurable Delivery Threshold */}
          <form className="ww-card" style={{ padding: 24 }} onSubmit={handleSaveSettings}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <Settings2 size={18} style={{ color: "var(--electric-blue)" }} />
              <h2 className="ww-display" style={{ fontSize: 20, margin: 0 }}>
                Хүргэлтийн босго тохиргоо
              </h2>
            </div>
            <p style={{ fontSize: 13, color: "var(--ink-muted)", margin: "0 0 16px", lineHeight: 1.6 }}>
              Хүргэлтийн төлбөр болон үнэгүй хүргэлтийн босгыг эндээс өөрчилснөөр сагс ба checkout тооцоололд шууд үйлчилнэ.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label htmlFor="admin-fee" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                  Хүргэлтийн төлбөр (₮)
                </label>
                <input
                  id="admin-fee"
                  type="number"
                  min={0}
                  step={1000}
                  className="ww-input"
                  value={standardFee}
                  onChange={(e) => setFeeDraft(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="admin-threshold" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                  Үнэгүй хүргэлтийн босго (₮)
                </label>
                <input
                  id="admin-threshold"
                  type="number"
                  min={0}
                  step={1000}
                  className="ww-input"
                  value={freeThreshold}
                  onChange={(e) => setThresholdDraft(e.target.value)}
                />
              </div>

              <button type="submit" disabled={savingSettings} className="ww-btn ww-btn-primary">
                <Truck size={15} />
                {savingSettings ? "Хадгалж байна..." : "Тохиргоо хадгалах"}
              </button>

              {savedNotice && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--emerald)", fontWeight: 600 }}>
                  <CheckCircle2 size={15} /> {savedNotice}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
