import { NextResponse } from "next/server";
import { getDeliverySettings, updateDeliverySettings } from "@/lib/order-engine";

export async function GET() {
  return NextResponse.json({
    ok: true,
    settings: getDeliverySettings(),
  });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      standardFee?: number;
      freeThreshold?: number;
    };

    const settings = updateDeliverySettings({
      standardFee: body.standardFee,
      freeThreshold: body.freeThreshold,
    });

    return NextResponse.json({
      ok: true,
      settings,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Хүргэлтийн тохиргоо шинэчлэхэд алдаа гарлаа." },
      { status: 400 }
    );
  }
}
