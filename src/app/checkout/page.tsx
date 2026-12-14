"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Info,
  Landmark,
  QrCode,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { CATALOG, formatMnt } from "@/lib/catalog";
import { validateOrganizationTin } from "@/lib/ebarimt";
import { UB_DISTRICTS } from "@/lib/order-engine";
import { useStore } from "@/lib/store-context";
import type {
  EBarimtRecipientType,
  OrderCalculationResult,
  PaymentMethodKey,
  WiwuOrder,
} from "@/lib/types";
import { EBarimtSelector } from "@/components/EBarimtSelector";
import { OrderCalculationCard } from "@/components/OrderCalculationCard";

let idempotencyCounter = 0;
function createIdempotencyKey(): string {
  idempotencyCounter += 1;
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ww-${crypto.randomUUID()}`;
  }
  return `ww-${Date.now()}-${idempotencyCounter}`;
}

const STEPS = [
  { id: 1, title: "Харилцагч" },
  { id: 2, title: "Хүргэлт" },
  { id: 3, title: "Төлбөр" },
  { id: 4, title: "Баталгаажуулах" },
] as const;

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, cartSubtotal, deliverySettings, saveOrder } = useStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // Step 1: Customer info (guest checkout supported)
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  // Step 2: Delivery
  const [deliveryMethod, setDeliveryMethod] = useState<"mongol_post" | "branch_pickup">("mongol_post");
  const [branchId, setBranchId] = useState(CATALOG.shop.branches[0]?.id || "computer-land");
  const [district, setDistrict] = useState<string>(UB_DISTRICTS[0]);
  const [address, setAddress] = useState("");
  const [locationDetails, setLocationDetails] = useState("");
  const [notes, setNotes] = useState("");

  // Step 3: Payment & eBarimt
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("qpay");
  const [ebarimtType, setEbarimtType] = useState<EBarimtRecipientType>("individual");
  const [organizationTin, setOrganizationTin] = useState("");
  const [organizationName, setOrganizationName] = useState("");

  // Server calculation & submission state
  const [serverCalc, setServerCalc] = useState<OrderCalculationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState<string>(() => createIdempotencyKey());

  const selectedBranch = useMemo(
    () => CATALOG.shop.branches.find((b) => b.id === branchId) || CATALOG.shop.branches[0],
    [branchId]
  );

  // Live server-side order calculation whenever cart or delivery method changes
  useEffect(() => {
    if (cart.length === 0) return;
    let cancelled = false;
    const payload = {
      items: cart.map((c) => ({
        productId: c.productId,
        variantId: c.variantId,
        quantity: c.quantity,
      })),
      deliveryMethod,
    };

    fetch("/api/order/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((res) => res.json())
      .then((data: { ok?: boolean; calculation?: OrderCalculationResult; error?: string }) => {
        if (cancelled) return;
        if (data.ok && data.calculation) {
          setServerCalc(data.calculation);
        } else if (data.error) {
          setErrorMsg(data.error);
        }
      })
      .catch(() => {
        // fallback preview uses client totals until final server confirmation
      });

    return () => {
      cancelled = true;
    };
  }, [cart, deliveryMethod]);

  const activeServerCalc = cart.length === 0 ? null : serverCalc;
  const effectiveSubtotal = activeServerCalc ? activeServerCalc.subtotal : cartSubtotal;
  const effectiveDeliveryFee = activeServerCalc
    ? activeServerCalc.deliveryFee
    : deliveryMethod === "branch_pickup" || cartSubtotal >= deliverySettings.freeThreshold
    ? 0
    : deliverySettings.standardFee;
  const effectiveTotal = activeServerCalc
    ? activeServerCalc.total
    : effectiveSubtotal + effectiveDeliveryFee;
  const effectiveFreeThreshold = activeServerCalc
    ? activeServerCalc.freeDeliveryThreshold
    : deliverySettings.freeThreshold;

  const validateStep1 = (): boolean => {
    if (customerName.trim().length < 2) {
      setErrorMsg("Захиалагчийн овог, нэрээ оруулна уу.");
      return false;
    }
    const cleanPhone = customerPhone.replace(/\s+/g, "").trim();
    if (!/^\d{8}$/.test(cleanPhone)) {
      setErrorMsg("8 оронтой хүчинтэй утасны дугаар оруулна уу.");
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const validateStep2 = (): boolean => {
    if (deliveryMethod === "mongol_post") {
      if (!district) {
        setErrorMsg("Хүргэлтийн дүүргээ сонгоно уу.");
        return false;
      }
      if (address.trim().length < 5) {
        setErrorMsg("Хүргэлтийн дэлгэрэнгүй хаягаа оруулна уу (байр, орц, тоот).");
        return false;
      }
    }
    setErrorMsg(null);
    return true;
  };

  const validateStep3 = (): boolean => {
    if (ebarimtType === "organization") {
      const check = validateOrganizationTin(organizationTin);
      if (!check.valid) {
        setErrorMsg(check.error || "Байгууллагын ТИН буруу байна.");
        return false;
      }
    }
    setErrorMsg(null);
    return true;
  };

  const goNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
    else if (step === 3 && validateStep3()) setStep(4);
  };

  const handleSubmitOrder = async () => {
    if (submitting) return;
    if (!validateStep1() || !validateStep2() || !validateStep3()) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          items: cart.map((c) => ({
            productId: c.productId,
            variantId: c.variantId,
            quantity: c.quantity,
          })),
          deliveryMethod,
          branchName: selectedBranch ? `${selectedBranch.name} (${selectedBranch.address})` : undefined,
          paymentMethod,
          ebarimt: {
            recipientType: ebarimtType,
            organizationTin: ebarimtType === "organization" ? organizationTin.trim() : undefined,
            organizationName: ebarimtType === "organization" ? organizationName.trim() : undefined,
          },
          customer: {
            name: customerName.trim(),
            phone: customerPhone.replace(/\s+/g, "").trim(),
            email: customerEmail.trim() || undefined,
            district,
            address: address.trim(),
            locationDetails: locationDetails.trim() || undefined,
            notes: notes.trim() || undefined,
          },
        }),
      });

      const data = (await res.json()) as { ok?: boolean; order?: WiwuOrder; error?: string };
      if (!res.ok || !data.ok || !data.order) {
        setErrorMsg(data.error || "Захиалга бүртгэхэд алдаа гарлаа.");
        setSubmitting(false);
        return;
      }

      saveOrder(data.order);
      router.push(`/orders?order=${encodeURIComponent(data.order.orderNumber)}`);
    } catch {
      setErrorMsg("Сервертэй холбогдоход алдаа гарлаа. Дахин оролдоно уу.");
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div style={{ padding: "56px 0 84px" }}>
        <div className="ww-container" style={{ maxWidth: 640 }}>
          <div className="ww-card" style={{ padding: "54px 24px", textAlign: "center" }}>
            <ShoppingBag size={42} strokeWidth={1.3} style={{ color: "var(--titanium)", marginBottom: 14 }} />
            <h1 className="ww-display" style={{ fontSize: 26, margin: "0 0 8px" }}>
              Захиалга хийх бүтээгдэхүүн алга байна
            </h1>
            <p style={{ color: "var(--ink-muted)", fontSize: 14.5, marginBottom: 22 }}>
              Эхлээд сагсандаа бүтээгдэхүүн нэмээд захиалгаа үргэлжлүүлээрэй.
            </p>
            <Link href="/products" className="ww-btn ww-btn-primary">
              Бүтээгдэхүүн сонгох <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const calcCard = (
    <OrderCalculationCard
      title="Захиалгын тооцоо"
      items={cart.map((c) => ({
        key: `${c.productId}-${c.variantId || "default"}`,
        name: c.variantName ? `${c.name} (${c.variantName})` : c.name,
        unitPrice: c.price,
        quantity: c.quantity,
      }))}
      subtotal={effectiveSubtotal}
      deliveryFee={effectiveDeliveryFee}
      freeThreshold={effectiveFreeThreshold}
      isPickup={deliveryMethod === "branch_pickup"}
      serverVerified={Boolean(serverCalc)}
    />
  );

  return (
    <div style={{ padding: "32px 0 84px" }}>
      <div className="ww-container">
        <div style={{ marginBottom: 24 }}>
          <span className="ww-eyebrow">Зочин захиалга · Бүртгэл шаардлагагүй</span>
          <h1 className="ww-display" style={{ fontSize: "clamp(1.85rem, 3.4vw, 2.65rem)", margin: "6px 0 0" }}>
            Захиалга баталгаажуулах
          </h1>
        </div>

        {/* Mobile expandable summary */}
        <div className="ww-mobile-summary" style={{ marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((o) => !o)}
            style={{
              width: "100%",
              padding: "14px 18px",
              borderRadius: 14,
              border: "none",
              background: "var(--obsidian)",
              color: "#ffffff",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              cursor: "pointer",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 700 }}>
              Нийт тооцоо ({cart.reduce((s, c) => s + c.quantity, 0)} ш)
              {mobileSummaryOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </span>
            <strong className="ww-display" style={{ fontSize: 18 }}>
              {formatMnt(effectiveTotal)}
            </strong>
          </button>
          {mobileSummaryOpen && <div style={{ marginTop: 10 }}>{calcCard}</div>}
        </div>

        {/* Step Indicator */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 8,
            marginBottom: 24,
          }}
        >
          {STEPS.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) setStep(s.id);
                }}
                style={{
                  padding: "11px 10px",
                  borderRadius: 12,
                  border: active
                    ? "1.5px solid var(--electric-blue)"
                    : "1px solid var(--border-subtle)",
                  background: done
                    ? "var(--deep-graphite)"
                    : active
                    ? "rgba(57, 121, 232, 0.08)"
                    : "#ffffff",
                  color: done ? "#ffffff" : "var(--deep-graphite)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: s.id < step ? "pointer" : "default",
                }}
              >
                <span
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 999,
                    background: done
                      ? "var(--emerald)"
                      : active
                      ? "var(--electric-blue)"
                      : "var(--cool-gray)",
                    color: done || active ? "#ffffff" : "var(--ink-muted)",
                    display: "inline-grid",
                    placeItems: "center",
                    fontSize: 11,
                    flexShrink: 0,
                  }}
                >
                  {done ? <Check size={12} /> : s.id}
                </span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div
            role="alert"
            style={{
              marginBottom: 18,
              padding: "12px 16px",
              borderRadius: 12,
              background: "rgba(220, 38, 38, 0.08)",
              border: "1px solid rgba(220, 38, 38, 0.25)",
              color: "#b91c1c",
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="ww-checkout-grid">
          <div className="ww-card" style={{ padding: 26 }}>
            {/* STEP 1 */}
            {step === 1 && (
              <div>
                <h2 className="ww-display" style={{ fontSize: 22, margin: "0 0 6px" }}>
                  1. Харилцагчийн мэдээлэл
                </h2>
                <p style={{ fontSize: 13.5, color: "var(--ink-muted)", margin: "0 0 20px" }}>
                  Бүртгэл үүсгэх шаардлагагүй. Хүргэлтийн ажилтан холбогдох мэдээллээ оруулна уу.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div>
                    <label htmlFor="chk-name" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                      Овог, нэр *
                    </label>
                    <input
                      id="chk-name"
                      data-testid="checkout-name"
                      type="text"
                      className="ww-input"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Жишээ: Бат-Эрдэнэ"
                    />
                  </div>

                  <div>
                    <label htmlFor="chk-phone" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                      Утасны дугаар (8 оронтой) *
                    </label>
                    <input
                      id="chk-phone"
                      data-testid="checkout-phone"
                      type="tel"
                      inputMode="numeric"
                      className="ww-input"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="99990031"
                    />
                  </div>

                  <div>
                    <label htmlFor="chk-email" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                      И-мэйл хаяг (заавал биш)
                    </label>
                    <input
                      id="chk-email"
                      data-testid="checkout-email"
                      type="email"
                      className="ww-input"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="name@example.com"
                    />
                  </div>
                </div>

                <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <Link href="/cart" className="ww-btn ww-btn-outline">
                    <ArrowLeft size={15} /> Сагс руу буцах
                  </Link>
                  <button type="button" data-testid="checkout-next-1" className="ww-btn ww-btn-primary" onClick={goNext}>
                    Хүргэлт сонгох <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <div>
                <h2 className="ww-display" style={{ fontSize: 22, margin: "0 0 6px" }}>
                  2. Хүргэлтийн сонголт
                </h2>
                <p style={{ fontSize: 13.5, color: "var(--ink-muted)", margin: "0 0 20px" }}>
                  {formatMnt(effectiveFreeThreshold)}-өөс дээш захиалгад хүргэлт үнэгүй. 21:00 цагаас өмнөх захиалга маргаашийн 11:00 цагаас эхлэн хүргэгдэнэ (Ням гарагт хүргэлтгүй).
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 18 }}>
                  <button
                    type="button"
                    data-testid="delivery-mongol-post"
                    onClick={() => setDeliveryMethod("mongol_post")}
                    style={{
                      padding: 16,
                      borderRadius: 14,
                      border:
                        deliveryMethod === "mongol_post"
                          ? "1.5px solid var(--electric-blue)"
                          : "1px solid var(--border-strong)",
                      background:
                        deliveryMethod === "mongol_post" ? "rgba(57, 121, 232, 0.06)" : "#ffffff",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <Truck size={18} style={{ color: "var(--electric-blue)" }} />
                      <strong style={{ fontSize: 13, color: effectiveSubtotal >= effectiveFreeThreshold ? "var(--emerald)" : "var(--deep-graphite)" }}>
                        {effectiveSubtotal >= effectiveFreeThreshold ? "Үнэгүй" : formatMnt(deliverySettings.standardFee)}
                      </strong>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Монгол шуудан ХХК</div>
                    <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
                      24–48 цагийн дотор хаягаар хүргэнэ
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="delivery-branch-pickup"
                    onClick={() => setDeliveryMethod("branch_pickup")}
                    style={{
                      padding: 16,
                      borderRadius: 14,
                      border:
                        deliveryMethod === "branch_pickup"
                          ? "1.5px solid var(--electric-blue)"
                          : "1px solid var(--border-strong)",
                      background:
                        deliveryMethod === "branch_pickup" ? "rgba(57, 121, 232, 0.06)" : "#ffffff",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <Building2 size={18} style={{ color: "var(--electric-blue)" }} />
                      <strong style={{ fontSize: 13, color: "var(--emerald)" }}>Үнэгүй (0₮)</strong>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Салбараас өөрөө авах</div>
                    <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginTop: 2 }}>
                      Улаанбаатарын 3 салбараас сонгоно
                    </div>
                  </button>
                </div>

                {deliveryMethod === "mongol_post" ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div>
                      <label htmlFor="chk-district" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                        Дүүрэг *
                      </label>
                      <select
                        id="chk-district"
                        data-testid="checkout-district"
                        className="ww-select"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                      >
                        {UB_DISTRICTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="chk-address" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                        Хороо, байр, орц, тоот *
                      </label>
                      <input
                        id="chk-address"
                        data-testid="checkout-address"
                        type="text"
                        className="ww-input"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Жишээ: 1-р хороо, 24-р байр, 2-р орц, 18 тоот"
                      />
                    </div>

                    <div>
                      <label htmlFor="chk-location" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                        Байршлын нэмэлт тайлбар (заавал биш)
                      </label>
                      <input
                        id="chk-location"
                        type="text"
                        className="ww-input"
                        value={locationDetails}
                        onChange={(e) => setLocationDetails(e.target.value)}
                        placeholder="Жишээ: Хажууд нь CU дэлгүүртэй"
                      />
                    </div>

                    <div>
                      <label htmlFor="chk-notes" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                        Хүргэлтийн тэмдэглэл (заавал биш)
                      </label>
                      <input
                        id="chk-notes"
                        type="text"
                        className="ww-input"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Очихоосоо өмнө залгаарай"
                      />
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {CATALOG.shop.branches.map((b) => (
                      <label
                        key={b.id}
                        style={{
                          padding: 14,
                          borderRadius: 12,
                          border:
                            branchId === b.id
                              ? "1.5px solid var(--electric-blue)"
                              : "1px solid var(--border-strong)",
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="radio"
                          name="branch"
                          checked={branchId === b.id}
                          onChange={() => setBranchId(b.id)}
                          style={{ accentColor: "var(--electric-blue)" }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{b.name}</div>
                          <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{b.address}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <button type="button" className="ww-btn ww-btn-outline" onClick={() => setStep(1)}>
                    <ArrowLeft size={15} /> Буцах
                  </button>
                  <button type="button" data-testid="checkout-next-2" className="ww-btn ww-btn-primary" onClick={goNext}>
                    Төлбөр сонгох <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div>
                <h2 className="ww-display" style={{ fontSize: 22, margin: "0 0 6px" }}>
                  3. Төлбөрийн нөхцөл ба eBarimt
                </h2>
                <p style={{ fontSize: 13.5, color: "var(--ink-muted)", margin: "0 0 18px" }}>
                  Бодит боломжит төлбөрийн хэлбэрээсээ сонгоно уу.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    {
                      key: "qpay" as PaymentMethodKey,
                      title: "QPay (Онлайн QR)",
                      desc: "Бүх банкны апп-аар төлөх (QPay түлхүүр идэвхтэй үед шууд QR үүсгэнэ)",
                      icon: <QrCode size={18} style={{ color: "var(--electric-blue)" }} />,
                    },
                    {
                      key: "bank_transfer" as PaymentMethodKey,
                      title: "Дансаар шилжүүлэх",
                      desc: "Захиалгын дугаараар шилжүүлж баталгаажуулах",
                      icon: <Landmark size={18} style={{ color: "var(--electric-blue)" }} />,
                    },
                    {
                      key: "branch_pickup_pay" as PaymentMethodKey,
                      title: "Салбар дээр төлөх",
                      desc: "Салбар дэлгүүр дээр бэлэн, карт эсвэл хуваан төлөлтөөр төлөх",
                      icon: <CreditCard size={18} style={{ color: "var(--electric-blue)" }} />,
                    },
                  ].map((opt) => (
                    <label
                      key={opt.key}
                      data-testid={`payment-${opt.key}`}
                      style={{
                        padding: 15,
                        borderRadius: 12,
                        border:
                          paymentMethod === opt.key
                            ? "1.5px solid var(--electric-blue)"
                            : "1px solid var(--border-strong)",
                        background:
                          paymentMethod === opt.key ? "rgba(57, 121, 232, 0.06)" : "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === opt.key}
                        onChange={() => setPaymentMethod(opt.key)}
                        style={{ accentColor: "var(--electric-blue)" }}
                      />
                      {opt.icon}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14.5 }}>{opt.title}</div>
                        <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: 14,
                    padding: "11px 14px",
                    borderRadius: 10,
                    background: "var(--soft-white)",
                    fontSize: 12.5,
                    color: "var(--ink-muted)",
                    display: "flex",
                    gap: 8,
                    alignItems: "flex-start",
                  }}
                >
                  <Info size={15} style={{ color: "var(--electric-blue)", flexShrink: 0, marginTop: 2 }} />
                  <span>
                    StorePay, Lend, TUS, OMNI, Pocket, Sono хуваан төлөх сонголтууд нь салбар дэлгүүр дээр эсвэл тусдаа зөвшөөрлөөр ашиглагдана.
                  </span>
                </div>

                <EBarimtSelector
                  recipientType={ebarimtType}
                  organizationTin={organizationTin}
                  organizationName={organizationName}
                  totalAmount={effectiveTotal}
                  onChangeType={setEbarimtType}
                  onChangeTin={setOrganizationTin}
                  onChangeOrgName={setOrganizationName}
                />

                <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <button type="button" className="ww-btn ww-btn-outline" onClick={() => setStep(2)}>
                    <ArrowLeft size={15} /> Буцах
                  </button>
                  <button type="button" data-testid="checkout-next-3" className="ww-btn ww-btn-primary" onClick={goNext}>
                    Хянаж баталгаажуулах <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4 */}
            {step === 4 && (
              <div>
                <h2 className="ww-display" style={{ fontSize: 22, margin: "0 0 6px" }}>
                  4. Захиалгаа хянаж баталгаажуулах
                </h2>
                <p style={{ fontSize: 13.5, color: "var(--ink-muted)", margin: "0 0 18px" }}>
                  Доорх мэдээллийг шалгаад захиалгаа илгээнэ үү. Үнэ болон нөөц сервер дээр дахин шалгагдана.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 14 }}>
                  <div style={{ padding: 14, borderRadius: 12, background: "var(--soft-white)" }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ink-muted)", marginBottom: 4 }}>
                      Харилцагч
                    </div>
                    <div><strong>{customerName}</strong> · {customerPhone}</div>
                    {customerEmail && <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>{customerEmail}</div>}
                  </div>

                  <div style={{ padding: 14, borderRadius: 12, background: "var(--soft-white)" }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ink-muted)", marginBottom: 4 }}>
                      Хүргэлт
                    </div>
                    {deliveryMethod === "branch_pickup" ? (
                      <div>
                        <strong>Салбараас өөрөө авах</strong> — {selectedBranch?.name} ({selectedBranch?.address})
                      </div>
                    ) : (
                      <div>
                        <strong>Монгол шуудан ХХК</strong> — {district}, {address}
                        {locationDetails ? ` (${locationDetails})` : ""}
                      </div>
                    )}
                  </div>

                  <div style={{ padding: 14, borderRadius: 12, background: "var(--soft-white)" }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "var(--ink-muted)", marginBottom: 4 }}>
                      Төлбөр ба eBarimt
                    </div>
                    <div>
                      Төлбөр:{" "}
                      <strong>
                        {paymentMethod === "qpay"
                          ? "QPay"
                          : paymentMethod === "bank_transfer"
                          ? "Дансаар шилжүүлэх"
                          : "Салбар дээр төлөх"}
                      </strong>
                    </div>
                    <div>
                      eBarimt:{" "}
                      <strong>
                        {ebarimtType === "organization"
                          ? `Байгууллага (ТИН: ${organizationTin})`
                          : "Хувь хүн"}
                      </strong>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <button type="button" className="ww-btn ww-btn-outline" onClick={() => setStep(3)}>
                    <ArrowLeft size={15} /> Буцах
                  </button>
                  <button
                    type="button"
                    data-testid="checkout-submit"
                    disabled={submitting}
                    className="ww-btn ww-btn-accent"
                    onClick={handleSubmitOrder}
                  >
                    {submitting ? "Бүртгэж байна..." : `Захиалга илгээх · ${formatMnt(effectiveTotal)}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Desktop Summary */}
          <div className="ww-desktop-summary ww-sticky-summary">{calcCard}</div>
        </div>
      </div>
    </div>
  );
}
