import type { OrderQPayInfo } from "./types";

const REQUIRED_VARS = [
  "QPAY_BASE_URL",
  "QPAY_USERNAME",
  "QPAY_PASSWORD",
  "QPAY_INVOICE_CODE",
  "QPAY_CALLBACK_URL",
] as const;

export interface QPayConfigStatus {
  configured: boolean;
  mode: "pending_config" | "sandbox" | "live";
  missingVars: string[];
  adminPath: string;
}

export function getQPayConfigStatus(): QPayConfigStatus {
  const missingVars = REQUIRED_VARS.filter((k) => !process.env[k]?.trim());
  if (missingVars.length > 0) {
    return {
      configured: false,
      mode: "pending_config",
      missingVars,
      adminPath: "erxes Admin → Settings → Payments → QPay",
    };
  }
  const baseUrl = (process.env.QPAY_BASE_URL || "").toLowerCase();
  const mode = baseUrl.includes("sandbox") ? "sandbox" : "live";
  return {
    configured: true,
    mode,
    missingVars: [],
    adminPath: "erxes Admin → Settings → Payments → QPay",
  };
}

export interface CreateQPayInvoiceInput {
  orderNumber: string;
  amount: number;
  description: string;
  customerPhone?: string;
}

export async function createQPayInvoice(input: CreateQPayInvoiceInput): Promise<OrderQPayInfo> {
  const status = getQPayConfigStatus();
  if (!status.configured) {
    return {
      mode: "pending_config",
      paid: false,
    };
  }

  const baseUrl = process.env.QPAY_BASE_URL!.replace(/\/$/, "");
  const username = process.env.QPAY_USERNAME!;
  const password = process.env.QPAY_PASSWORD!;
  const invoiceCode = process.env.QPAY_INVOICE_CODE!;
  const callbackUrl = process.env.QPAY_CALLBACK_URL!;

  const basicAuth = Buffer.from(`${username}:${password}`).toString("base64");
  const tokenRes = await fetch(`${baseUrl}/v2/auth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    throw new Error(`QPay auth failed with status ${tokenRes.status}`);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error("QPay auth did not return an access token");
  }

  const invoiceRes = await fetch(`${baseUrl}/v2/invoice`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      invoice_code: invoiceCode,
      sender_invoice_no: input.orderNumber,
      invoice_receiver_code: input.customerPhone || "guest",
      invoice_description: input.description,
      amount: Math.round(input.amount),
      callback_url: `${callbackUrl}${callbackUrl.includes("?") ? "&" : "?"}order=${encodeURIComponent(input.orderNumber)}`,
    }),
    cache: "no-store",
  });

  if (!invoiceRes.ok) {
    throw new Error(`QPay invoice creation failed with status ${invoiceRes.status}`);
  }

  const inv = (await invoiceRes.json()) as {
    invoice_id?: string;
    qr_text?: string;
    qr_image?: string;
    urls?: Array<{ name: string; description: string; logo: string; link: string }>;
  };

  return {
    invoiceId: inv.invoice_id,
    mode: status.mode,
    qrText: inv.qr_text,
    qrImage: inv.qr_image ? `data:image/png;base64,${inv.qr_image}` : undefined,
    urls: inv.urls || [],
    paid: false,
  };
}
