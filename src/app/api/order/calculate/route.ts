import { NextResponse } from "next/server";
import {
  calculateDeliveryQuote,
  calculateOrderServer,
  getDeliverySettings,
  type CalculateItemInput,
} from "@/lib/order-engine";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      items?: CalculateItemInput[];
      deliveryMethod?: "mongol_post" | "branch_pickup";
      quoteSubtotal?: number;
    };

    const deliveryMethod = body.deliveryMethod === "branch_pickup" ? "branch_pickup" : "mongol_post";

    // Optional pure threshold quote helper (no items needed, read-only calculation)
    if (typeof body.quoteSubtotal === "number" && (!body.items || body.items.length === 0)) {
      const quote = calculateDeliveryQuote(body.quoteSubtotal, deliveryMethod, getDeliverySettings());
      return NextResponse.json({
        ok: true,
        calculation: {
          items: [],
          discountAmount: 0,
          ...quote,
          source: "server",
        },
      });
    }

    const result = calculateOrderServer({
      items: body.items || [],
      deliveryMethod,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error, code: result.code },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      calculation: result.calculation,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Захиалгын тооцоолол хийхэд алдаа гарлаа." },
      { status: 400 }
    );
  }
}
