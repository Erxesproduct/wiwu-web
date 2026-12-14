import { NextResponse } from "next/server";
import { createQPayInvoice, getQPayConfigStatus } from "@/lib/qpay";

export async function GET() {
  const status = getQPayConfigStatus();
  return NextResponse.json({
    ok: true,
    ...status,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      orderNumber?: string;
      amount?: number;
      description?: string;
      customerPhone?: string;
    };

    if (!body.orderNumber || typeof body.amount !== "number" || body.amount <= 0) {
      return NextResponse.json(
        { ok: false, error: "Захиалгын дугаар болон хүчинтэй дүн шаардлагатай." },
        { status: 400 }
      );
    }

    const invoice = await createQPayInvoice({
      orderNumber: body.orderNumber,
      amount: body.amount,
      description: body.description || `WiWU Mongolia захиалга #${body.orderNumber}`,
      customerPhone: body.customerPhone,
    });

    return NextResponse.json({
      ok: true,
      status: getQPayConfigStatus(),
      qpay: invoice,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "QPay нэхэмжлэх үүсгэхэд алдаа гарлаа.",
      },
      { status: 500 }
    );
  }
}
