import type { EBarimtRecipientType, OrderEBarimtInfo } from "./types";

const REQUIRED_VARS = [
  "EBARIMT_POSAPI_URL",
  "EBARIMT_MERCHANT_TIN",
  "EBARIMT_BRANCH_NO",
] as const;

export interface EBarimtConfigStatus {
  configured: boolean;
  mode: "pending_posapi" | "sandbox" | "live";
  missingVars: string[];
  adminPath: string;
}

export function getEBarimtConfigStatus(): EBarimtConfigStatus {
  const missingVars = REQUIRED_VARS.filter((k) => !process.env[k]?.trim());
  if (missingVars.length > 0) {
    return {
      configured: false,
      mode: "pending_posapi",
      missingVars,
      adminPath: "erxes Admin → Settings → eBarimt (PosAPI 3.0)",
    };
  }
  const url = (process.env.EBARIMT_POSAPI_URL || "").toLowerCase();
  const mode = url.includes("sandbox") || url.includes("test") ? "sandbox" : "live";
  return {
    configured: true,
    mode,
    missingVars: [],
    adminPath: "erxes Admin → Settings → eBarimt (PosAPI 3.0)",
  };
}

export function calculateVatBreakdown(totalAmount: number): { vatAmount: number; netAmount: number } {
  const safeTotal = Math.max(0, Math.round(totalAmount));
  // Mongolia VAT is 10% included in retail price: VAT = total / 11
  const vatAmount = Math.round(safeTotal / 11);
  const netAmount = Math.max(0, safeTotal - vatAmount);
  return { vatAmount, netAmount };
}

export function validateOrganizationTin(tin: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = tin.replace(/\s+/g, "").trim();
  if (!cleaned) {
    return { valid: false, cleaned, error: "Байгууллагын регистрийн дугаар (ТИН) оруулна уу." };
  }
  if (!/^\d{7}$|^\d{11}$/.test(cleaned)) {
    return { valid: false, cleaned, error: "Байгууллагын ТИН нь 7 эсвэл 11 оронтой тоо байх ёстой." };
  }
  return { valid: true, cleaned };
}

export interface IssueEBarimtInput {
  orderNumber: string;
  totalAmount: number;
  recipientType: EBarimtRecipientType;
  organizationTin?: string;
  organizationName?: string;
}

export async function issueEBarimtReceipt(input: IssueEBarimtInput): Promise<OrderEBarimtInfo> {
  const { vatAmount, netAmount } = calculateVatBreakdown(input.totalAmount);
  const status = getEBarimtConfigStatus();

  if (input.recipientType === "organization") {
    const check = validateOrganizationTin(input.organizationTin || "");
    if (!check.valid) {
      throw new Error(check.error || "Байгууллагын ТИН буруу байна.");
    }
  }

  if (!status.configured) {
    return {
      recipientType: input.recipientType,
      organizationTin: input.recipientType === "organization" ? input.organizationTin?.trim() : undefined,
      organizationName: input.recipientType === "organization" ? input.organizationName?.trim() : undefined,
      vatAmount,
      netAmount,
      receiptStatus: "pending_posapi",
    };
  }

  const posUrl = process.env.EBARIMT_POSAPI_URL!.replace(/\/$/, "");
  const merchantTin = process.env.EBARIMT_MERCHANT_TIN!;
  const branchNo = process.env.EBARIMT_BRANCH_NO!;

  const res = await fetch(`${posUrl}/rest/receipt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: input.recipientType === "organization" ? "B2B_RECEIPT" : "B2C_RECEIPT",
      merchantTin,
      branchNo,
      customerTin: input.recipientType === "organization" ? input.organizationTin?.trim() : undefined,
      totalAmount: Math.round(input.totalAmount),
      totalVAT: vatAmount,
      billIdSuffix: input.orderNumber,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`PosAPI 3.0 responded with status ${res.status}`);
  }

  const data = (await res.json()) as { id?: string; ddtd?: string };
  return {
    recipientType: input.recipientType,
    organizationTin: input.recipientType === "organization" ? input.organizationTin?.trim() : undefined,
    organizationName: input.recipientType === "organization" ? input.organizationName?.trim() : undefined,
    vatAmount,
    netAmount,
    receiptStatus: status.mode === "sandbox" ? "issued_sandbox" : "issued",
    ddtd: data.ddtd || data.id,
  };
}
