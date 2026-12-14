import { NextResponse } from "next/server";
import { getEBarimtConfigStatus, issueEBarimtReceipt } from "@/lib/ebarimt";
import type { EBarimtRecipientType } from "@/lib/types";

export async function GET() {
  return NextResponse.json({
    ok: true,
    ...getEBarimtConfigStatus(),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      orderNumber?: string;
      totalAmount?: number;
      recipientType?: EBarimtRecipientType;
      organizationTin?: string;
      organizationName?: string;
    };

    if (!body.orderNumber || typeof body.totalAmount !== "number" || body.totalAmount <= 0) {
      return NextResponse.json(
        { ok: false, error: "Захиалгын дугаар болон хүчинтэй дүн шаардлагатай." },
        { status: 400 }
      );
    }

    const receipt = await issueEBarimtReceipt({
      orderNumber: body.orderNumber,
      totalAmount: body.totalAmount,
      recipientType: body.recipientType === "organization" ? "organization" : "individual",
      organizationTin: body.organizationTin,
      organizationName: body.organizationName,
    });

    return NextResponse.json({
      ok: true,
      status: getEBarimtConfigStatus(),
      ebarimt: receipt,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "eBarimt баримт үүсгэхэд алдаа гарлаа.",
      },
      { status: 400 }
    );
  }
}
