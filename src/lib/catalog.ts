import catalogJson from "@/data/catalog.json";
import type { CatalogData, CategoryInfo, CategorySlug, DeviceSlug, Product } from "./types";

export const CATALOG = catalogJson as unknown as CatalogData;

export function getAllProducts(): Product[] {
  return CATALOG.products;
}

export function getInStockProducts(): Product[] {
  return CATALOG.products.filter((p) => p.inStock);
}

export function getProductById(id: number): Product | undefined {
  return CATALOG.products.find((p) => p.id === id);
}

export function getCategories(): CategoryInfo[] {
  return CATALOG.categories;
}

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  return CATALOG.categories.find((c) => c.slug === slug);
}

export function getProductsByCategory(slug: CategorySlug, onlyInStock = false): Product[] {
  return CATALOG.products.filter((p) => p.categorySlug === slug && (!onlyInStock || p.inStock));
}

export function getProductsByDevice(device: DeviceSlug, modelFilter?: string): Product[] {
  return CATALOG.products.filter((p) => {
    if (!p.inStock) return false;
    if (!p.compatibleDevices.includes(device)) return false;
    if (modelFilter && modelFilter !== "all") {
      const target = modelFilter.toLowerCase();
      return (
        p.compatibleModels.some((m) => m.toLowerCase() === target) ||
        p.name.toLowerCase().includes(target)
      );
    }
    return true;
  });
}

export function getVerifiedModelsForDevice(device: DeviceSlug): string[] {
  const counts = new Map<string, number>();
  for (const p of CATALOG.products) {
    if (!p.inStock || !p.compatibleDevices.includes(device)) continue;
    for (const m of p.compatibleModels) {
      counts.set(m, (counts.get(m) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([m]) => m)
    .slice(0, 10);
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const sameCat = CATALOG.products.filter(
    (p) => p.id !== product.id && p.inStock && p.categorySlug === product.categorySlug
  );
  return sameCat.slice(0, limit);
}

export function formatMnt(amount: number): string {
  return `${Math.round(amount).toLocaleString("en-US")}₮`;
}
