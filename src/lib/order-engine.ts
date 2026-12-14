import crypto from "node:crypto";
import { CATALOG } from "./catalog";
import { calculateVatBreakdown } from "./ebarimt";
import type {
  CartItem,
  DeliverySettings,
  OrderCalculationResult,
  OrderStatusKey,
  WiwuOrder,
} from "./types";

export const UB_DISTRICTS = [
  "Сүхбаатар дүүрэг",
  "Чингэлтэй дүүрэг",
  "Баянгол дүүрэг",
  "Баянзүрх дүүрэг",
  "Хан-Уул дүүрэг",
  "Сонгинохайрхан дүүрэг",
  "Налайх дүүрэг",
  "Багануур дүүрэг",
  "Багахангай дүүрэг",
] as const;

export const ORDER_STATUS_META: Record<
  OrderStatusKey,
  { label: string; description: string; step: number; tone: "neutral" | "blue" | "green" | "danger" }
> = {
  pending_payment: {
    label: "Төлбөр хүлээгдэж байна",
    description: "Захиалга бүртгэгдсэн бөгөөд төлбөр баталгаажихыг хүлээж байна.",
    step: 1,
    tone: "neutral",
  },
  paid: {
    label: "Төлбөр төлөгдсөн",
    description: "Захиалгын төлбөр амжилттай хүлээн авлаа.",
    step: 2,
    tone: "blue",
  },
  confirmed: {
    label: "Баталгаажсан",
    description: "Менежер захиалга болон нөөцийг баталгаажууллаа.",
    step: 3,
    tone: "blue",
  },
  preparing: {
    label: "Бэлтгэж байна",
    description: "Бүтээгдэхүүнийг шалгаж, савлаж бэлтгэж байна.",
    step: 4,
    tone: "blue",
  },
  registered_delivery: {
    label: "Хүргэлтэд бүртгэсэн",
    description: "Монгол шуудан ХХК-ийн хүргэлтийн бүртгэлд шилжүүллээ.",
    step: 5,
    tone: "blue",
  },
  dispatched: {
    label: "Хүргэлтэд гарсан",
    description: "Хүргэлтийн ажилтан таны хаяг руу замдаа гарлаа (24–48 цаг).",
    step: 6,
    tone: "blue",
  },
  delivered: {
    label: "Хүргэгдсэн",
    description: "Захиалга амжилттай хүлээлгэн өглөө.",
    step: 7,
    tone: "green",
  },
  cancelled: {
    label: "Цуцлагдсан",
    description: "Захиалга цуцлагдсан.",
    step: 0,
    tone: "danger",
  },
};

export const ORDER_STATUS_FLOW: OrderStatusKey[] = [
  "pending_payment",
  "paid",
  "confirmed",
  "preparing",
  "registered_delivery",
  "dispatched",
  "delivered",
  "cancelled",
];

interface RuntimeStore {
  settings: DeliverySettings;
  orders: WiwuOrder[];
  idempotencyMap: Record<string, string>;
}

const globalForWiwu = globalThis as unknown as { __wiwuRuntimeStore?: RuntimeStore };

function getInitialSettings(): DeliverySettings {
  const envFee = Number(process.env.WIWU_DELIVERY_FEE);
  const envThreshold = Number(process.env.WIWU_FREE_DELIVERY_THRESHOLD);
  return {
    standardFee: Number.isFinite(envFee) && envFee >= 0 ? Math.round(envFee) : 9000,
    freeThreshold: Number.isFinite(envThreshold) && envThreshold >= 0 ? Math.round(envThreshold) : 199000,
    carrier: "Монгол шуудан ХХК",
    eta: "Хүргэлт гарснаас хойш 24–48 цаг",
    cutoffHour: "21:00",
    sundayAvailable: false,
  };
}

function getRuntimeStore(): RuntimeStore {
  if (!globalForWiwu.__wiwuRuntimeStore) {
    globalForWiwu.__wiwuRuntimeStore = {
      settings: getInitialSettings(),
      orders: [],
      idempotencyMap: {},
    };
  }
  return globalForWiwu.__wiwuRuntimeStore;
}

export function getDeliverySettings(): DeliverySettings {
  return { ...getRuntimeStore().settings };
}

export function updateDeliverySettings(patch: Partial<Pick<DeliverySettings, "standardFee" | "freeThreshold">>): DeliverySettings {
  const store = getRuntimeStore();
  if (typeof patch.standardFee === "number" && Number.isFinite(patch.standardFee) && patch.standardFee >= 0) {
    store.settings.standardFee = Math.round(patch.standardFee);
  }
  if (typeof patch.freeThreshold === "number" && Number.isFinite(patch.freeThreshold) && patch.freeThreshold >= 0) {
    store.settings.freeThreshold = Math.round(patch.freeThreshold);
  }
  return { ...store.settings };
}

export function calculateDeliveryQuote(
  subtotal: number,
  deliveryMethod: "mongol_post" | "branch_pickup",
  settings: DeliverySettings = getDeliverySettings()
) {
  const safeSubtotal = Math.max(0, Math.round(subtotal));
  const isPickup = deliveryMethod === "branch_pickup";
  const isFreeDelivery = isPickup || safeSubtotal >= settings.freeThreshold;
  const deliveryFee = isFreeDelivery ? 0 : settings.standardFee;
  const remainingForFreeDelivery = isPickup ? 0 : Math.max(0, settings.freeThreshold - safeSubtotal);
  const total = safeSubtotal + deliveryFee;
  const { vatAmount, netAmount } = calculateVatBreakdown(total);
  return {
    subtotal: safeSubtotal,
    deliveryFee,
    freeDeliveryThreshold: settings.freeThreshold,
    remainingForFreeDelivery,
    isFreeDelivery,
    total,
    vatAmount,
    netAmount,
  };
}

export interface CalculateItemInput {
  productId: number;
  variantId?: string;
  quantity: number;
}

export type ServerCalculationOutcome =
  | { ok: true; calculation: OrderCalculationResult; resolvedCartItems: CartItem[] }
  | { ok: false; error: string; code: "EMPTY_CART" | "PRODUCT_NOT_FOUND" | "OUT_OF_STOCK" | "INSUFFICIENT_STOCK" };

export function calculateOrderServer(params: {
  items: CalculateItemInput[];
  deliveryMethod: "mongol_post" | "branch_pickup";
  settings?: DeliverySettings;
}): ServerCalculationOutcome {
  const settings = params.settings || getDeliverySettings();
  if (!Array.isArray(params.items) || params.items.length === 0) {
    return { ok: false, error: "Сагс хоосон байна.", code: "EMPTY_CART" };
  }

  const resolvedLines: OrderCalculationResult["items"] = [];
  const resolvedCartItems: CartItem[] = [];

  for (const req of params.items) {
    const qty = Math.floor(Number(req.quantity));
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: "Бүтээгдэхүүний тоо ширхэг 1 буюу түүнээс дээш байх ёстой.", code: "INSUFFICIENT_STOCK" };
    }

    const product = CATALOG.products.find((p) => p.id === Number(req.productId));
    if (!product) {
      return {
        ok: false,
        error: `Бүтээгдэхүүн (#${req.productId}) каталогиос олдсонгүй.`,
        code: "PRODUCT_NOT_FOUND",
      };
    }

    if (!product.inStock) {
      return {
        ok: false,
        error: `"${product.name}" одоогоор дууссан тул захиалах боломжгүй.`,
        code: "OUT_OF_STOCK",
      };
    }

    const variant = req.variantId
      ? product.variants.find((v) => v.id === req.variantId)
      : undefined;

    if (req.variantId && !variant) {
      return {
        ok: false,
        error: `"${product.name}" бүтээгдэхүүний сонголт олдсонгүй.`,
        code: "PRODUCT_NOT_FOUND",
      };
    }

    if (variant && !variant.inStock) {
      return {
        ok: false,
        error: `"${product.name} (${variant.name})" одоогоор дууссан байна.`,
        code: "OUT_OF_STOCK",
      };
    }

    const availableStock = variant
      ? Math.max(0, variant.stock)
      : product.hasInventory
      ? Math.max(0, product.stock)
      : 25;

    if (qty > availableStock) {
      return {
        ok: false,
        error: `"${product.name}" бүтээгдэхүүний нөөц ${availableStock} ширхэг байгаа тул ${qty} ширхэгийг захиалах боломжгүй.`,
        code: "INSUFFICIENT_STOCK",
      };
    }

    const unitPrice = variant ? variant.price : product.price;
    const lineTotal = unitPrice * qty;

    resolvedLines.push({
      productId: product.id,
      variantId: variant?.id,
      variantName: variant?.name,
      name: product.name,
      unitPrice,
      quantity: qty,
      lineTotal,
      availableStock,
    });

    resolvedCartItems.push({
      productId: product.id,
      variantId: variant?.id,
      variantName: variant?.name,
      name: product.name,
      price: unitPrice,
      compareAtPrice: product.compareAtPrice,
      image: product.thumbnail,
      quantity: qty,
      maxStock: availableStock,
      sku: product.sku,
      categoryLabel: product.categoryLabel,
    });
  }

  const subtotal = resolvedLines.reduce((sum, line) => sum + line.lineTotal, 0);
  const discountAmount = 0;
  const quote = calculateDeliveryQuote(subtotal - discountAmount, params.deliveryMethod, settings);

  return {
    ok: true,
    resolvedCartItems,
    calculation: {
      items: resolvedLines,
      subtotal,
      discountAmount,
      deliveryFee: quote.deliveryFee,
      freeDeliveryThreshold: quote.freeDeliveryThreshold,
      remainingForFreeDelivery: quote.remainingForFreeDelivery,
      isFreeDelivery: quote.isFreeDelivery,
      total: quote.total,
      vatAmount: quote.vatAmount,
      netAmount: quote.netAmount,
      source: "server",
    },
  };
}

export function generateOrderNumber(): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const rand = crypto.randomInt(1000, 9999);
  return `WW-${ymd}-${rand}`;
}

export function findOrderByIdempotencyKey(key?: string): WiwuOrder | undefined {
  if (!key) return undefined;
  const store = getRuntimeStore();
  const orderNumber = store.idempotencyMap[key];
  if (!orderNumber) return undefined;
  return store.orders.find((o) => o.orderNumber === orderNumber);
}

export function saveServerOrder(order: WiwuOrder): WiwuOrder {
  const store = getRuntimeStore();
  store.orders = [order, ...store.orders.filter((o) => o.orderNumber !== order.orderNumber)];
  if (order.idempotencyKey) {
    store.idempotencyMap[order.idempotencyKey] = order.orderNumber;
  }
  return order;
}

export function listServerOrders(): WiwuOrder[] {
  return [...getRuntimeStore().orders];
}

export function updateServerOrderStatus(
  orderNumber: string,
  status: OrderStatusKey,
  note?: string
): WiwuOrder | null {
  const store = getRuntimeStore();
  const idx = store.orders.findIndex((o) => o.orderNumber === orderNumber);
  if (idx < 0) return null;
  const current = store.orders[idx];
  const nowIso = new Date().toISOString();
  const updated: WiwuOrder = {
    ...current,
    status,
    paymentStatus:
      status === "paid" ||
      status === "confirmed" ||
      status === "preparing" ||
      status === "registered_delivery" ||
      status === "dispatched" ||
      status === "delivered"
        ? "paid"
        : current.paymentStatus,
    statusHistory: [
      ...current.statusHistory,
      {
        status,
        timestamp: nowIso,
        note: note || ORDER_STATUS_META[status].description,
      },
    ],
  };
  store.orders[idx] = updated;
  return updated;
}
