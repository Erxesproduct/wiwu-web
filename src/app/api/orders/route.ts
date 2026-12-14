import { NextResponse } from "next/server";
import { issueEBarimtReceipt, validateOrganizationTin } from "@/lib/ebarimt";
import {
  calculateOrderServer,
  findOrderByIdempotencyKey,
  generateOrderNumber,
  listServerOrders,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_META,
  saveServerOrder,
  updateServerOrderStatus,
  type CalculateItemInput,
} from "@/lib/order-engine";
import { createQPayInvoice } from "@/lib/qpay";
import type { EBarimtRecipientType, OrderStatusKey, PaymentMethodKey, WiwuOrder } from "@/lib/types";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderNumber = url.searchParams.get("orderNumber");
  const all = listServerOrders();
  if (orderNumber) {
    const found = all.find((o) => o.orderNumber === orderNumber);
    return NextResponse.json({ ok: true, order: found || null });
  }
  return NextResponse.json({ ok: true, orders: all });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      idempotencyKey?: string;
      items?: CalculateItemInput[];
      deliveryMethod?: "mongol_post" | "branch_pickup";
      branchName?: string;
      paymentMethod?: PaymentMethodKey;
      ebarimt?: {
        recipientType?: EBarimtRecipientType;
        organizationTin?: string;
        organizationName?: string;
      };
      customer?: {
        name?: string;
        phone?: string;
        email?: string;
        district?: string;
        address?: string;
        locationDetails?: string;
        notes?: string;
      };
    };

    // Duplicate submission protection
    if (body.idempotencyKey) {
      const existing = findOrderByIdempotencyKey(body.idempotencyKey);
      if (existing) {
        return NextResponse.json({ ok: true, deduplicated: true, order: existing });
      }
    }

    const name = (body.customer?.name || "").trim();
    const phone = (body.customer?.phone || "").replace(/\s+/g, "").trim();
    if (!name || name.length < 2) {
      return NextResponse.json({ ok: false, error: "Захиалагчийн нэрээ оруулна уу." }, { status: 400 });
    }
    if (!/^\d{8}$/.test(phone)) {
      return NextResponse.json(
        { ok: false, error: "8 оронтой хүчинтэй утасны дугаар оруулна уу." },
        { status: 400 }
      );
    }

    const deliveryMethod = body.deliveryMethod === "branch_pickup" ? "branch_pickup" : "mongol_post";
    const district = (body.customer?.district || "").trim();
    const address = (body.customer?.address || "").trim();

    if (deliveryMethod === "mongol_post" && (!district || address.length < 5)) {
      return NextResponse.json(
        { ok: false, error: "Хүргэлтийн дүүрэг болон дэлгэрэнгүй хаягаа оруулна уу." },
        { status: 400 }
      );
    }

    const recipientType: EBarimtRecipientType =
      body.ebarimt?.recipientType === "organization" ? "organization" : "individual";
    if (recipientType === "organization") {
      const tinCheck = validateOrganizationTin(body.ebarimt?.organizationTin || "");
      if (!tinCheck.valid) {
        return NextResponse.json({ ok: false, error: tinCheck.error }, { status: 400 });
      }
    }

    // Strict server-side price, stock & delivery calculation
    const calcResult = calculateOrderServer({
      items: body.items || [],
      deliveryMethod,
    });

    if (!calcResult.ok) {
      return NextResponse.json(
        { ok: false, error: calcResult.error, code: calcResult.code },
        { status: 400 }
      );
    }

    const { calculation, resolvedCartItems } = calcResult;
    const orderNumber = generateOrderNumber();
    const paymentMethod: PaymentMethodKey =
      body.paymentMethod === "bank_transfer" || body.paymentMethod === "branch_pickup_pay"
        ? body.paymentMethod
        : "qpay";

    const qpay =
      paymentMethod === "qpay"
        ? await createQPayInvoice({
            orderNumber,
            amount: calculation.total,
            description: `WiWU Mongolia захиалга #${orderNumber}`,
            customerPhone: phone,
          })
        : undefined;

    const ebarimt = await issueEBarimtReceipt({
      orderNumber,
      totalAmount: calculation.total,
      recipientType,
      organizationTin: body.ebarimt?.organizationTin,
      organizationName: body.ebarimt?.organizationName,
    });

    const nowIso = new Date().toISOString();
    const order: WiwuOrder = {
      orderNumber,
      idempotencyKey: body.idempotencyKey,
      createdAt: nowIso,
      status: "pending_payment",
      statusHistory: [
        {
          status: "pending_payment",
          timestamp: nowIso,
          note: ORDER_STATUS_META.pending_payment.description,
        },
      ],
      paymentMethod,
      paymentStatus: "pending",
      qpay,
      ebarimt,
      deliveryMethod,
      deliveryLabel:
        deliveryMethod === "branch_pickup"
          ? body.branchName || "Салбараас өөрөө авах"
          : "Монгол шуудан ХХК (24–48 цаг)",
      deliveryFee: calculation.deliveryFee,
      subtotal: calculation.subtotal,
      discountAmount: calculation.discountAmount,
      total: calculation.total,
      items: resolvedCartItems,
      customer: {
        name,
        phone,
        email: body.customer?.email?.trim() || undefined,
        district: deliveryMethod === "branch_pickup" ? "Салбараас авах" : district,
        address: deliveryMethod === "branch_pickup" ? body.branchName || "Салбар дэлгүүр" : address,
        locationDetails: body.customer?.locationDetails?.trim() || undefined,
        notes: body.customer?.notes?.trim() || undefined,
      },
    };

    saveServerOrder(order);

    return NextResponse.json({
      ok: true,
      order,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Захиалга үүсгэхэд алдаа гарлаа.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      orderNumber?: string;
      status?: OrderStatusKey;
      note?: string;
    };

    if (!body.orderNumber || !body.status || !ORDER_STATUS_FLOW.includes(body.status)) {
      return NextResponse.json(
        { ok: false, error: "Захиалгын дугаар болон хүчинтэй төлөв шаардлагатай." },
        { status: 400 }
      );
    }

    const updated = updateServerOrderStatus(body.orderNumber, body.status, body.note);
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Захиалга олдсонгүй." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, order: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "Төлөв шинэчлэхэд алдаа гарлаа." }, { status: 400 });
  }
}
