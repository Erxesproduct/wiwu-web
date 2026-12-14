export type CategorySlug =
  | "bag"
  | "case"
  | "power-cables"
  | "audio"
  | "mouse-keyboards"
  | "content-creativity"
  | "protector"
  | "in-car"
  | "smart-watch";

export type DeviceSlug = "iphone" | "ipad" | "macbook" | "apple-watch" | "airpods" | "other";

export type OrderStatusKey =
  | "pending_payment"
  | "paid"
  | "confirmed"
  | "preparing"
  | "registered_delivery"
  | "dispatched"
  | "delivered"
  | "cancelled";

export type PaymentMethodKey = "qpay" | "bank_transfer" | "branch_pickup_pay";

export type EBarimtRecipientType = "individual" | "organization";

export interface ProductVariant {
  id: string;
  name: string;
  price: number;
  stock: number;
  inStock: boolean;
}

export interface Product {
  id: number;
  sku: string;
  modelNumber: string;
  name: string;
  categorySlug: CategorySlug;
  categoryLabel: string;
  categoryEnLabel: string;
  subCategoryLabel: string;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number;
  hasInventory: boolean;
  stock: number;
  inStock: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  createdAt: string;
  compatibleDevices: DeviceSlug[];
  compatibleModels: string[];
  variants: ProductVariant[];
  thumbnail: string;
  images: string[];
  description: string;
  warranty: string;
  sourceUrl: string;
}

export interface CategoryInfo {
  slug: CategorySlug;
  enName: string;
  mnName: string;
  description: string;
  sceneImage: string;
  representativeImage: string;
  totalCount: number;
  inStockCount: number;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
}

export interface BranchInfo {
  id: string;
  name: string;
  address: string;
}

export interface CatalogData {
  generatedAt: string;
  source: string;
  shop: {
    id: number;
    name: string;
    distributor: string;
    phone: string;
    email: string;
    facebook: string;
    instagram: string;
    logo: string;
    about: string;
    aboutImage: string;
    location?: {
      lat: number;
      lng: number;
      mapUrl: string;
      embedUrl: string;
    };
    branches: BranchInfo[];
    deliveryRule: string;
    paymentRule: string;
  };
  stats: {
    totalProducts: number;
    inStockProducts: number;
    soldOutProducts: number;
    onSaleProducts: number;
    faqCount: number;
  };
  categories: CategoryInfo[];
  faqs: FaqItem[];
  products: Product[];
}

export interface CartItem {
  productId: number;
  variantId?: string;
  variantName?: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
  quantity: number;
  maxStock: number;
  sku: string;
  categoryLabel: string;
}

export interface DeliverySettings {
  standardFee: number;
  freeThreshold: number;
  carrier: string;
  eta: string;
  cutoffHour: string;
  sundayAvailable: boolean;
}

export interface OrderCalculationResult {
  items: Array<{
    productId: number;
    variantId?: string;
    variantName?: string;
    name: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    availableStock: number;
  }>;
  subtotal: number;
  discountAmount: number;
  discountCode?: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  remainingForFreeDelivery: number;
  isFreeDelivery: boolean;
  total: number;
  vatAmount: number;
  netAmount: number;
  source: "server" | "client_preview";
}

export interface OrderQPayInfo {
  invoiceId?: string;
  mode: "pending_config" | "sandbox" | "live";
  qrText?: string;
  qrImage?: string;
  urls?: Array<{ name: string; description: string; logo: string; link: string }>;
  paid: boolean;
}

export interface OrderEBarimtInfo {
  recipientType: EBarimtRecipientType;
  organizationTin?: string;
  organizationName?: string;
  vatAmount: number;
  netAmount: number;
  receiptStatus: "pending_posapi" | "issued_sandbox" | "issued";
  ddtd?: string;
}

export interface WiwuOrder {
  orderNumber: string;
  idempotencyKey?: string;
  createdAt: string;
  status: OrderStatusKey;
  statusHistory: Array<{
    status: OrderStatusKey;
    timestamp: string;
    note: string;
  }>;
  paymentMethod: PaymentMethodKey;
  paymentStatus: "pending" | "paid";
  qpay?: OrderQPayInfo;
  ebarimt: OrderEBarimtInfo;
  deliveryMethod: "mongol_post" | "branch_pickup";
  deliveryLabel: string;
  deliveryFee: number;
  subtotal: number;
  discountAmount: number;
  total: number;
  items: CartItem[];
  customer: {
    name: string;
    phone: string;
    email?: string;
    district: string;
    address: string;
    locationDetails?: string;
    notes?: string;
  };
}
