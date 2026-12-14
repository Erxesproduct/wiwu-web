"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Laptop, MonitorSmartphone, Smartphone, Tablet, Watch, Headphones } from "lucide-react";
import { getProductsByDevice, getVerifiedModelsForDevice } from "@/lib/catalog";
import type { DeviceSlug } from "@/lib/types";
import { ProductCard } from "./ProductCard";

const DEVICES: Array<{
  slug: DeviceSlug;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { slug: "macbook", label: "MacBook", subtitle: "Цүнх, кейс, USB-C Hub, хамгаалалт", icon: Laptop },
  { slug: "iphone", label: "iPhone", subtitle: "Кейс, дэлгэц ба камер хамгаалалт, MagSafe", icon: Smartphone },
  { slug: "ipad", label: "iPad", subtitle: "Keyboard кейс, Stylus үзэг, хавтас", icon: Tablet },
  { slug: "apple-watch", label: "Apple Watch", subtitle: "Оосор, хамгаалалтын шил, цэнэглэгч", icon: Watch },
  { slug: "airpods", label: "AirPods", subtitle: "Хамгаалалтын кейс ба дагалдах хэрэгсэл", icon: Headphones },
  { slug: "other", label: "Бусад төхөөрөмж", subtitle: "Powerbank, цэнэглэгч, аудио, автомашин", icon: MonitorSmartphone },
];

export function DeviceFinder() {
  const [activeDevice, setActiveDevice] = useState<DeviceSlug>("macbook");
  const [activeModel, setActiveModel] = useState<string>("all");

  const verifiedModels = useMemo(() => getVerifiedModelsForDevice(activeDevice), [activeDevice]);
  const matchingProducts = useMemo(
    () => getProductsByDevice(activeDevice, activeModel).slice(0, 4),
    [activeDevice, activeModel]
  );

  const handleSelectDevice = (slug: DeviceSlug) => {
    setActiveDevice(slug);
    setActiveModel("all");
  };

  return (
    <section className="ww-section" style={{ background: "var(--cool-gray)", borderTop: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div className="ww-container">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 26,
          }}
        >
          <div style={{ maxWidth: 640 }}>
            <div className="ww-eyebrow" style={{ color: "var(--electric-blue)" }}>
              SMART DEVICE COMPATIBILITY FINDER
            </div>
            <h2 className="ww-display" style={{ fontSize: "clamp(28px, 3.8vw, 44px)", margin: "8px 0 8px" }}>
              Өөрийн төхөөрөмжид тохирох хэрэгслээ олоорой
            </h2>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-muted)" }}>
              Зөвхөн бүтээгдэхүүний бодит мэдээллээр баталгаажсан тохирох кейс, хамгаалалт, цүнх, Hub болон дагалдах хэрэгслүүдийг харуулна.
            </p>
          </div>
          <Link href="/products" className="ww-btn ww-btn-outline-dark" style={{ minHeight: 40, padding: "8px 16px" }}>
            Бүх каталог <ArrowRight size={14} />
          </Link>
        </div>

        {/* Device selector pills */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: 10,
            marginBottom: 18,
          }}
        >
          {DEVICES.map((d) => {
            const Icon = d.icon;
            const active = d.slug === activeDevice;
            return (
              <button
                key={d.slug}
                type="button"
                onClick={() => handleSelectDevice(d.slug)}
                style={{
                  textAlign: "left",
                  padding: "14px 16px",
                  borderRadius: 12,
                  border: active ? "1.5px solid var(--electric-blue)" : "1px solid var(--border-subtle)",
                  background: active ? "var(--graphite)" : "#ffffff",
                  color: active ? "#ffffff" : "var(--graphite)",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 14.5 }}>
                  <Icon size={17} />
                  <span>{d.label}</span>
                </div>
                <div style={{ fontSize: 12, marginTop: 4, opacity: active ? 0.78 : 0.65 }}>
                  {d.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Verified exact models when available */}
        {verifiedModels.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 24 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)", marginRight: 4 }}>
              Баталгаажсан загвар:
            </span>
            <button
              type="button"
              onClick={() => setActiveModel("all")}
              style={{
                padding: "6px 13px",
                borderRadius: 999,
                border: activeModel === "all" ? "1.5px solid var(--electric-blue)" : "1px solid var(--border-subtle)",
                background: activeModel === "all" ? "var(--electric-blue)" : "#ffffff",
                color: activeModel === "all" ? "#ffffff" : "var(--graphite)",
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Бүгд
            </button>
            {verifiedModels.map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setActiveModel(mod)}
                style={{
                  padding: "6px 13px",
                  borderRadius: 999,
                  border: activeModel === mod ? "1.5px solid var(--electric-blue)" : "1px solid var(--border-subtle)",
                  background: activeModel === mod ? "var(--electric-blue)" : "#ffffff",
                  color: activeModel === mod ? "#ffffff" : "var(--graphite)",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {mod}
              </button>
            ))}
          </div>
        )}

        {matchingProducts.length > 0 ? (
          <div className="ww-grid-4">
            {matchingProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="ww-card" style={{ padding: 28, textAlign: "center", color: "var(--ink-muted)" }}>
            Энэ сонголтод одоогоор бэлэн бүтээгдэхүүн байхгүй байна.
          </div>
        )}
      </div>
    </section>
  );
}
