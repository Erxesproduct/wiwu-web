"use client";

import React from "react";
import { Building2, ReceiptText, User } from "lucide-react";
import { formatMnt } from "@/lib/catalog";
import { calculateVatBreakdown, validateOrganizationTin } from "@/lib/ebarimt";
import type { EBarimtRecipientType } from "@/lib/types";

interface EBarimtSelectorProps {
  recipientType: EBarimtRecipientType;
  organizationTin: string;
  organizationName: string;
  totalAmount: number;
  onChangeType: (type: EBarimtRecipientType) => void;
  onChangeTin: (tin: string) => void;
  onChangeOrgName: (name: string) => void;
}

export function EBarimtSelector({
  recipientType,
  organizationTin,
  organizationName,
  totalAmount,
  onChangeType,
  onChangeTin,
  onChangeOrgName,
}: EBarimtSelectorProps) {
  const { vatAmount, netAmount } = calculateVatBreakdown(totalAmount);
  const tinValidation =
    recipientType === "organization" && organizationTin.trim().length > 0
      ? validateOrganizationTin(organizationTin)
      : null;

  return (
    <div className="ww-card" style={{ padding: 20, marginTop: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <ReceiptText size={18} style={{ color: "var(--electric-blue)" }} />
        <strong style={{ fontSize: 15 }}>eBarimt НӨАТ-ын баримтын төрөл</strong>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
        <button
          type="button"
          data-testid="ebarimt-individual"
          onClick={() => onChangeType("individual")}
          style={{
            padding: "12px 14px",
            borderRadius: 12,
            border:
              recipientType === "individual"
                ? "1.5px solid var(--electric-blue)"
                : "1px solid var(--border-strong)",
            background:
              recipientType === "individual" ? "rgba(57, 121, 232, 0.08)" : "#ffffff",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 700,
            fontSize: 13.5,
            color: "var(--deep-graphite)",
          }}
        >
          <User size={16} style={{ color: "var(--electric-blue)" }} />
          Хувь хүн
        </button>

        <button
          type="button"
          data-testid="ebarimt-organization"
          onClick={() => onChangeType("organization")}
          style={{
            padding: "12px 14px",
            borderRadius: 12,
            border:
              recipientType === "organization"
                ? "1.5px solid var(--electric-blue)"
                : "1px solid var(--border-strong)",
            background:
              recipientType === "organization" ? "rgba(57, 121, 232, 0.08)" : "#ffffff",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 700,
            fontSize: 13.5,
            color: "var(--deep-graphite)",
          }}
        >
          <Building2 size={16} style={{ color: "var(--electric-blue)" }} />
          Байгууллага
        </button>
      </div>

      {recipientType === "organization" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginTop: 14 }}>
          <div>
            <label htmlFor="ebarimt-tin" style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 5 }}>
              Байгууллагын ТИН (7 эсвэл 11 оронтой) *
            </label>
            <input
              id="ebarimt-tin"
              data-testid="ebarimt-tin-input"
              type="text"
              inputMode="numeric"
              className="ww-input"
              value={organizationTin}
              onChange={(e) => onChangeTin(e.target.value)}
              placeholder="Жишээ: 5123456"
            />
            {tinValidation && !tinValidation.valid && (
              <div style={{ color: "var(--danger)", fontSize: 12, marginTop: 4 }}>
                {tinValidation.error}
              </div>
            )}
          </div>
          <div>
            <label htmlFor="ebarimt-org-name" style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 5 }}>
              Байгууллагын нэр (заавал биш)
            </label>
            <input
              id="ebarimt-org-name"
              type="text"
              className="ww-input"
              value={organizationName}
              onChange={(e) => onChangeOrgName(e.target.value)}
              placeholder="ХХК / Байгууллагын нэр"
            />
          </div>
        </div>
      )}

      <div
        style={{
          marginTop: 14,
          padding: "10px 12px",
          borderRadius: 10,
          background: "var(--soft-white)",
          fontSize: 12.5,
          color: "var(--ink-muted)",
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <span>НӨАТ-гүй дүн: <strong style={{ color: "var(--deep-graphite)" }}>{formatMnt(netAmount)}</strong></span>
        <span>НӨАТ (10%): <strong style={{ color: "var(--deep-graphite)" }}>{formatMnt(vatAmount)}</strong></span>
      </div>
    </div>
  );
}
