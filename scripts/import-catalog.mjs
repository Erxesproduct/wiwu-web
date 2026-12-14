import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const SHOP_URL = "https://wiwu.mn";
const API_BASE = "https://api.zochil.io/v3";
const SHOP_ID = 18763;

const HERO_SRC =
  "C:\\Users\\PC\\.t3\\userdata\\attachments\\a2d86be4-4c5d-43aa-9b26-6825bcc93180-9f1b6689-27d4-4643-b5a6-d0f6fbb36df4.png";

const LIFESTYLE_SCENES = [
  {
    src: "C:\\Users\\PC\\.t3\\userdata\\attachments\\a2d86be4-4c5d-43aa-9b26-6825bcc93180-b4bf4f63-dfb2-4a20-beb1-54757940a60f.png",
    out: "scene-bag-sleeve.webp",
    maxW: 1200,
    maxH: 1200,
  },
  {
    src: "C:\\Users\\PC\\.t3\\userdata\\attachments\\a2d86be4-4c5d-43aa-9b26-6825bcc93180-1cfdbddb-6cbf-424d-becd-69de42a39bd0.png",
    out: "scene-workspace.webp",
    maxW: 1400,
    maxH: 1400,
  },
  {
    src: "C:\\Users\\PC\\.t3\\userdata\\attachments\\a2d86be4-4c5d-43aa-9b26-6825bcc93180-ddf341be-b83b-4a8d-9ce7-6b7096d21a36.png",
    out: "scene-travel-pack.webp",
    maxW: 1200,
    maxH: 1200,
  },
  {
    src: "C:\\Users\\PC\\.t3\\userdata\\attachments\\a2d86be4-4c5d-43aa-9b26-6825bcc93180-ab1dc277-b26a-4787-93a1-dd80007238f7.png",
    out: "scene-audio-dark.webp",
    maxW: 1400,
    maxH: 1000,
  },
];

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "src", "data");
const IMG_DIR = path.join(ROOT, "public", "images");
const PROD_IMG_DIR = path.join(IMG_DIR, "products");
const BRAND_IMG_DIR = path.join(IMG_DIR, "brands");
const SCENE_IMG_DIR = path.join(IMG_DIR, "scenes");

for (const d of [DATA_DIR, IMG_DIR, PROD_IMG_DIR, BRAND_IMG_DIR, SCENE_IMG_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

function cleanText(value) {
  if (!value || typeof value !== "string") return "";
  return value
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/\u2028/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function stripHtml(html) {
  if (!html || typeof html !== "string") return "";
  return html
    .replace(/<img[^>]*>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h1|h2|h3|h4|div|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function extractNextProps(html) {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error("Missing __NEXT_DATA__");
  return JSON.parse(m[1])?.props?.pageProps || {};
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return await res.text();
}

function parseJsonSafe(str, fallback = []) {
  if (!str) return fallback;
  if (typeof str !== "string") return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function hashUrl(url) {
  return crypto.createHash("sha1").update(url).digest("hex").slice(0, 14);
}

const urlCache = new Map();
async function downloadToWebp(url, destDir, publicPrefix, maxDim = 900, quality = 82, fixedName = null) {
  if (!url || typeof url !== "string" || !url.startsWith("http")) return null;
  const key = `${publicPrefix}:${fixedName || url}:${maxDim}`;
  if (urlCache.has(key)) return urlCache.get(key);

  const fileName = fixedName || `${hashUrl(url)}.webp`;
  const absPath = path.join(destDir, fileName);
  const publicPath = `${publicPrefix}/${fileName}`;

  if (fs.existsSync(absPath) && fs.statSync(absPath).size > 200) {
    urlCache.set(key, publicPath);
    return publicPath;
  }

  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", Accept: "image/*,*/*;q=0.8" } });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 100) return null;
    await sharp(buf)
      .rotate()
      .resize(maxDim, maxDim, { fit: "inside", withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toFile(absPath);
    urlCache.set(key, publicPath);
    return publicPath;
  } catch {
    return null;
  }
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
  return results;
}

function extractImages(raw) {
  const urls = [];
  const parsed = parseJsonSafe(raw.images, []);
  if (Array.isArray(parsed)) {
    for (const entry of parsed) {
      if (typeof entry === "string" && entry.startsWith("http")) urls.push(entry);
      else if (entry?.url && typeof entry.url === "string" && entry.url.startsWith("http")) urls.push(entry.url);
    }
  }
  if (raw.image && typeof raw.image === "string" && raw.image.startsWith("http") && !urls.includes(raw.image)) {
    urls.unshift(raw.image);
  }
  if (raw.thumbnail && typeof raw.thumbnail === "string" && raw.thumbnail.startsWith("http") && !urls.includes(raw.thumbnail)) {
    urls.unshift(raw.thumbnail);
  }
  return Array.from(new Set(urls));
}

const CATEGORY_DEFS = [
  { id: 136596, slug: "bag", enName: "Bag", mnName: "Цүнх", desc: "Зөөврийн компьютерын цүнх, үүргэвч, хэтэвч, хавтас ба аяллын уут", scene: "/images/scenes/scene-bag-sleeve.webp", childIds: [168684, 136600, 136599, 136598, 136597] },
  { id: 136586, slug: "case", enName: "Case", mnName: "Кейс", desc: "iPhone, iPad, MacBook болон AirPods-д зориулсан хамгаалалтын гэр", scene: "/images/scenes/scene-workspace.webp", childIds: [136590, 136589, 136588, 136587] },
  { id: 136581, slug: "power-cables", enName: "Power and Cables", mnName: "Цэнэглэгч, кабель", desc: "GaN цэнэглэгч, powerbank, хурдан цэнэглэгч кабель, Type-C Hub", scene: "/images/scenes/hero-wiwu-desktop.webp", childIds: [136585, 136584, 136583, 136582] },
  { id: 136592, slug: "audio", enName: "Audio", mnName: "Аудио", desc: "Утасгүй чихэвч, чанга яригч ба контент бичлэгийн микрофон", scene: "/images/scenes/scene-audio-dark.webp", childIds: [169530, 136595, 136593] },
  { id: 136591, slug: "mouse-keyboards", enName: "Mouse and Keyboards", mnName: "Mouse, Keyboard", desc: "Утасгүй гар, чимээгүй хулгана ба iPad keyboard кейс", scene: "/images/scenes/scene-workspace.webp", childIds: [] },
  { id: 136576, slug: "content-creativity", enName: "Content and Creativity", mnName: "Бүтээлч хэрэгсэл", desc: "Тавиур, Stylus үзэг, гэрэлтүүлэг ба ажлын ширээний шийдэл", scene: "/images/scenes/scene-workspace.webp", childIds: [136580, 136579, 136578, 136577] },
  { id: 136570, slug: "protector", enName: "Protector", mnName: "Хамгаалалт", desc: "iPhone, iPad, MacBook, Apple Watch дэлгэц болон камерын хамгаалалт", scene: "/images/scenes/scene-bag-sleeve.webp", childIds: [136575, 136574, 136573, 136571] },
  { id: 168594, slug: "in-car", enName: "In Car", mnName: "Автомашины хэрэгсэл", desc: "Автомашины утас тогтоогч, MagSafe цэнэглэгч ба дагалдах хэрэгсэл", scene: "/images/scenes/scene-travel-pack.webp", childIds: [] },
  { id: 136567, slug: "smart-watch", enName: "Smart Watch and Bands", mnName: "Smart Watch", desc: "Ухаалаг цаг, Apple Watch оосор ба хамгаалалтын хэрэгсэл", scene: "/images/scenes/scene-travel-pack.webp", childIds: [] },
];

const CHILD_NAME_BY_ID = new Map([
  [168684, "Хэтэвч (Wallet)"],
  [136600, "Гар цүнх (Hand bag)"],
  [136599, "Хавтас цүнх (Sleeve)"],
  [136598, "Үүргэвч (Backpack)"],
  [136597, "Хэрэгслийн уут (Pouch)"],
  [136590, "MacBook кейс"],
  [136589, "iPad кейс"],
  [136588, "iPhone кейс"],
  [136587, "AirPods кейс"],
  [136585, "Цэнэглэгч"],
  [136584, "Кабель"],
  [136583, "Powerbank"],
  [136582, "Type-C Hub"],
  [169530, "Микрофон"],
  [136595, "Чихэвч"],
  [136593, "Чанга яригч"],
  [136580, "Тавиур & тогтоогч"],
  [136579, "Stylus үзэг"],
  [136578, "Гэрэл"],
  [136577, "Бусад хэрэгсэл"],
  [136575, "MacBook хамгаалалт"],
  [136574, "Apple Watch хамгаалалт"],
  [136573, "iPhone хамгаалалт"],
  [136571, "iPad хамгаалалт"],
]);

function resolveCategory(raw) {
  const catIds = Array.isArray(raw.categories) ? raw.categories.map(Number) : [];
  if (raw.category_id) catIds.unshift(Number(raw.category_id));
  for (const def of CATEGORY_DEFS) {
    if (catIds.includes(def.id) || def.childIds.some((cid) => catIds.includes(cid))) {
      const subId = def.childIds.find((cid) => catIds.includes(cid));
      return {
        slug: def.slug,
        mnName: def.mnName,
        enName: def.enName,
        subLabel: subId ? CHILD_NAME_BY_ID.get(subId) || def.mnName : def.mnName,
      };
    }
  }
  const hay = (raw.name || "").toLowerCase();
  if (/bag|sleeve|backpack|pouch|wallet|цүнх/i.test(hay)) return { slug: "bag", mnName: "Цүнх", enName: "Bag", subLabel: "Цүнх" };
  if (/case|кейс|гэр/i.test(hay)) return { slug: "case", mnName: "Кейс", enName: "Case", subLabel: "Кейс" };
  if (/power|charger|cable|hub|кабель|цэнэглэгч|adapter/i.test(hay)) return { slug: "power-cables", mnName: "Цэнэглэгч, кабель", enName: "Power and Cables", subLabel: "Цэнэглэгч, кабель" };
  if (/headphone|earbud|speaker|mic|audio|чихэвч/i.test(hay)) return { slug: "audio", mnName: "Аудио", enName: "Audio", subLabel: "Аудио" };
  if (/mouse|keyboard|хулгана|гар/i.test(hay)) return { slug: "mouse-keyboards", mnName: "Mouse, Keyboard", enName: "Mouse and Keyboards", subLabel: "Mouse, Keyboard" };
  if (/protector|glass|film|наалт|хамгаалалт/i.test(hay)) return { slug: "protector", mnName: "Хамгаалалт", enName: "Protector", subLabel: "Хамгаалалт" };
  if (/car|машин/i.test(hay)) return { slug: "in-car", mnName: "Автомашины хэрэгсэл", enName: "In Car", subLabel: "Автомашины хэрэгсэл" };
  if (/watch|band|цаг|оосор/i.test(hay)) return { slug: "smart-watch", mnName: "Smart Watch", enName: "Smart Watch and Bands", subLabel: "Smart Watch" };
  return { slug: "content-creativity", mnName: "Бүтээлч хэрэгсэл", enName: "Content and Creativity", subLabel: "Бүтээлч хэрэгсэл" };
}

/**
 * Strictly verified compatibility extraction from actual product title, category IDs, and description.
 * Never invents model compatibility.
 */
function extractVerifiedCompatibility(raw, catIds, name, desc) {
  const hay = `${name} ${desc}`;
  const devices = new Set();
  const models = new Set();

  if (catIds.includes(136588) || catIds.includes(136573) || /\biphone\b/i.test(hay)) {
    devices.add("iphone");
    for (const m of hay.matchAll(/\biPhone\s*(?:1[2-7]|SE|X[SR]?)(?:\s*(?:Pro\s*Max|Pro|Plus|Mini|Air))?\b/gi)) {
      models.add(m[0].replace(/\s+/g, " ").trim());
    }
  }
  if (catIds.includes(136589) || catIds.includes(136571) || catIds.includes(136579) || /\bipad\b/i.test(hay)) {
    devices.add("ipad");
    for (const m of hay.matchAll(/\biPad\s*(?:Pro|Air|Mini)?\s*(?:\d{1,2}(?:\.\d)?(?:\s*["”inch]+)?|\d{1,2}(?:th|rd|nd)?\s*gen)?/gi)) {
      const cleaned = m[0].replace(/\s+/g, " ").trim();
      if (cleaned.length >= 6) models.add(cleaned);
    }
  }
  if (
    catIds.includes(136590) ||
    catIds.includes(136575) ||
    catIds.includes(136599) ||
    catIds.includes(136582) ||
    /\b(macbook|laptop|notebook)\b/i.test(hay)
  ) {
    devices.add("macbook");
    for (const m of hay.matchAll(/\bMacBook\s*(?:Air|Pro)?\s*(?:M[1-4])?\s*(?:1[3-6](?:\.\d)?(?:\s*["”inch]+)?)?/gi)) {
      const cleaned = m[0].replace(/\s+/g, " ").trim();
      if (cleaned.length >= 9) models.add(cleaned);
    }
    for (const m of hay.matchAll(/\b(13\.3|13\.6|14\.2|15\.4|15\.6|16\.2|13|14|15|16)\s*(?:inch|инч|"|”)/gi)) {
      models.add(`Laptop ${m[1]}"`);
    }
  }
  if (catIds.includes(136574) || catIds.includes(136567) || /\b(apple\s*watch|iwatch|watch\s*ultra|watch\s*band)\b/i.test(hay)) {
    devices.add("apple-watch");
    for (const m of hay.matchAll(/\b(?:Apple\s*Watch|iWatch)\s*(?:Ultra\s*2?|SE|Series\s*\d+)?\s*(?:\d{2}mm)?/gi)) {
      const cleaned = m[0].replace(/\s+/g, " ").trim();
      if (cleaned.length >= 8) models.add(cleaned);
    }
    for (const m of hay.matchAll(/\b(38|40|41|42|44|45|46|49)\s*mm\b/gi)) {
      models.add(`Apple Watch ${m[1]}mm`);
    }
  }
  if (catIds.includes(136587) || /\bairpods?\b/i.test(hay)) {
    devices.add("airpods");
    for (const m of hay.matchAll(/\bAirPods?\s*(?:Pro\s*2?|Max|3|4|2)?/gi)) {
      const cleaned = m[0].replace(/\s+/g, " ").trim();
      if (cleaned.length >= 6) models.add(cleaned);
    }
  }

  if (devices.size === 0) {
    devices.add("other");
  }

  return {
    devices: Array.from(devices),
    models: Array.from(models).slice(0, 6),
  };
}

function extractModelCode(name, sku) {
  const m = name.match(/\b([A-Z]{1,4}[-]?[0-9]{2,4}[A-Z0-9-]*)\b/);
  return m ? m[1] : sku;
}

async function main() {
  console.log("1. Converting official WiWU Hero & lifestyle scenes to local WebP...");
  if (!fs.existsSync(HERO_SRC)) throw new Error(`Missing Hero source: ${HERO_SRC}`);
  const hMeta = await sharp(HERO_SRC).metadata();
  await sharp(HERO_SRC)
    .rotate()
    .resize(1920, 1080, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 87, effort: 5 })
    .toFile(path.join(SCENE_IMG_DIR, "hero-wiwu-desktop.webp"));

  // Mobile 4:3 crop centered cleanly across MacBook, Bag, Headphones, Powerbank, USB-C Hub, Keyboard, Mouse
  const mCropW = Math.round(hMeta.width * 0.84);
  const mCropLeft = Math.round((hMeta.width - mCropW) / 2);
  await sharp(HERO_SRC)
    .rotate()
    .extract({ left: mCropLeft, top: 0, width: mCropW, height: hMeta.height })
    .resize(1080, 810, { fit: "cover", position: "center" })
    .webp({ quality: 86, effort: 5 })
    .toFile(path.join(SCENE_IMG_DIR, "hero-wiwu-mobile.webp"));

  for (const sc of LIFESTYLE_SCENES) {
    if (!fs.existsSync(sc.src)) continue;
    await sharp(sc.src)
      .rotate()
      .resize(sc.maxW, sc.maxH, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85, effort: 4 })
      .toFile(path.join(SCENE_IMG_DIR, sc.out));
  }
  console.log("   Saved hero-wiwu-desktop.webp, hero-wiwu-mobile.webp, and 4 lifestyle scenes.");

  console.log("2. Fetching WiWU catalog pages from wiwu.mn...");
  const page1Html = await fetchHtml(`${SHOP_URL}/products?page=1`);
  const pp1 = extractNextProps(page1Html);
  const shop = pp1.shop || pp1.currentShop || {};
  const bestsellerIds = (pp1.bestsellerIds || []).map(Number);
  const totalCount = Number(pp1.totalCount || 104);
  const perPage = Number(pp1.products?.length || 24);
  const totalPages = Math.max(1, Math.ceil(totalCount / perPage));

  const productMap = new Map();
  for (const p of pp1.products || []) {
    if (p?.id) productMap.set(Number(p.id), p);
  }
  const pageNums = [];
  for (let pg = 2; pg <= totalPages; pg++) pageNums.push(pg);
  await runPool(pageNums, 4, async (pg) => {
    const html = await fetchHtml(`${SHOP_URL}/products?page=${pg}`);
    const pp = extractNextProps(html);
    for (const p of pp.products || []) {
      if (p?.id) productMap.set(Number(p.id), p);
    }
  });
  console.log(`   Collected ${productMap.size} unique WiWU products across ${totalPages} pages.`);

  console.log("3. Fetching individual product detail pages (descriptions, variants, exact stock)...");
  const rawList = Array.from(productMap.values());
  const detailMap = new Map();
  let done = 0;
  await runPool(rawList, 8, async (item) => {
    const catId = item.category_id || (Array.isArray(item.categories) && item.categories[0]) || 136596;
    try {
      const html = await fetchHtml(`${SHOP_URL}/products/${catId}/${item.id}`);
      const pp = extractNextProps(html);
      if (pp.product) detailMap.set(Number(item.id), pp.product);
    } catch {
      // keep list item
    }
    done++;
    if (done % 30 === 0 || done === rawList.length) {
      console.log(`   Detail pages fetched: ${done}/${rawList.length}`);
    }
  });

  console.log("4. Fetching /faq and /about...");
  const [faqHtml, aboutHtml] = await Promise.all([
    fetchHtml(`${SHOP_URL}/faq`).catch(() => ""),
    fetchHtml(`${SHOP_URL}/about`).catch(() => ""),
  ]);

  const faqItems = [];
  if (faqHtml) {
    try {
      const fp = extractNextProps(faqHtml);
      for (const it of fp.items || []) {
        const q = cleanText(it.question || it.title || "");
        const a = stripHtml(it.answer || it.body || "");
        if (q && a) faqItems.push({ id: Number(it.id || faqItems.length + 1), question: q, answer: a });
      }
    } catch {
      // ignore
    }
  }

  let aboutBody =
    'WiWU брэнд нь 2011 онд үүсгэн байгуулагдсан MacBook, iPad, гар утасны дагалдах хэрэгсэл, техник хангамж үйлдвэрлэдэг Хонг Конгийн брэнд юм. Монгол дахь албан ёсны борлуулагч нь "Алимны хальс" дэлгүүр буюу "Бэст Бизнес" ХХК юм.';
  let aboutImage = "/images/scenes/scene-workspace.webp";
  if (aboutHtml) {
    try {
      const ap = extractNextProps(aboutHtml);
      const parsed = stripHtml(ap?.page?.body || "");
      if (parsed) aboutBody = parsed;
      if (ap?.page?.image) {
        const local = await downloadToWebp(ap.page.image, BRAND_IMG_DIR, "/images/brands", 1400, 84, "wiwu-store.webp");
        if (local) aboutImage = local;
      }
    } catch {
      // ignore
    }
  }

  const logoLocal = await downloadToWebp(shop.logo, BRAND_IMG_DIR, "/images/brands", 400, 88, "wiwu-logo.webp");

  console.log("5. Normalizing products and converting product images to local WebP...");
  const products = [];
  const usedSkus = new Set();

  await runPool(rawList, 8, async (listItem) => {
    const detail = detailMap.get(Number(listItem.id)) || {};
    const merged = { ...listItem, ...detail };
    const id = Number(merged.id);
    const name = cleanText(merged.name || "");
    if (!name) return;

    const regularPrice = Number(merged.price || 0);
    const salePrice = Number(merged.sale_price || 0);
    if (regularPrice <= 0) return;

    const hasDiscount = salePrice > 0 && salePrice < regularPrice;
    const effectivePrice = hasDiscount ? salePrice : regularPrice;
    const compareAtPrice = hasDiscount ? regularPrice : null;

    const hasInventory = Boolean(merged.has_inventory);
    const rawStock = merged.stock === null || merged.stock === undefined ? null : Number(merged.stock);
    const isEnabled = (merged.status || "enabled") === "enabled";
    const inStock = isEnabled && (!hasInventory || (rawStock !== null && rawStock > 0));
    const stock = hasInventory ? Math.max(0, rawStock || 0) : 25;

    const catIds = Array.isArray(merged.categories) ? merged.categories.map(Number) : [];
    const cat = resolveCategory(merged);

    const imgUrls = extractImages(merged);
    const localImages = [];
    for (const u of imgUrls.slice(0, 6)) {
      const local = await downloadToWebp(u, PROD_IMG_DIR, "/images/products", 900, 82);
      if (local) localImages.push(local);
    }

    const catDef = CATEGORY_DEFS.find((c) => c.slug === cat.slug);
    const thumbnail = localImages[0] || catDef?.scene || "/images/scenes/scene-workspace.webp";
    const images = localImages.length > 0 ? localImages : [thumbnail];

    const rawDesc = stripHtml(merged.description || merged.short_description || "");
    const description =
      rawDesc ||
      `Хонг Конгийн WiWU брэндийн албан ёсны ${cat.subLabel.toLowerCase()} — ${name}. Албан ёсны дистрибьютерийн 6 сарын баталгаатай.`;

    let sku = cleanText(merged.sku || "") || `WW-${id}`;
    if (usedSkus.has(sku.toLowerCase())) sku = `${sku}-${id}`;
    usedSkus.add(sku.toLowerCase());

    const modelNumber = extractModelCode(name, sku);
    const compat = extractVerifiedCompatibility(merged, catIds, name, rawDesc);

    // Extract real options/variants if present on Zochil product detail
    const rawOptions = Array.isArray(merged.all_options) && merged.all_options.length > 0
      ? merged.all_options
      : Array.isArray(merged.variants)
      ? merged.variants
      : [];
    const variants = rawOptions
      .filter((v) => v && (v.name || v.title || v.option_value))
      .map((v, idx) => {
        const vPrice = Number(v.sale_price || v.price || effectivePrice);
        const vStock = v.stock !== undefined && v.stock !== null ? Number(v.stock) : stock;
        return {
          id: String(v.id || `${id}-v${idx}`),
          name: cleanText(v.name || v.title || v.option_value || ""),
          price: Math.round(vPrice > 0 ? vPrice : effectivePrice),
          stock: Math.max(0, vStock),
          inStock: !hasInventory || vStock > 0,
        };
      });

    products.push({
      id,
      sku,
      modelNumber,
      name,
      categorySlug: cat.slug,
      categoryLabel: cat.mnName,
      categoryEnLabel: cat.enName,
      subCategoryLabel: cat.subLabel,
      price: Math.round(effectivePrice),
      compareAtPrice: compareAtPrice ? Math.round(compareAtPrice) : null,
      discountPercent: compareAtPrice ? Math.round(((compareAtPrice - effectivePrice) / compareAtPrice) * 100) : 0,
      hasInventory,
      stock,
      inStock,
      isBestseller: bestsellerIds.includes(id),
      isFeatured: Boolean(merged.featured),
      createdAt: merged.created_at || "2025-01-01T00:00:00Z",
      compatibleDevices: compat.devices,
      compatibleModels: compat.models,
      variants,
      thumbnail,
      images,
      description,
      warranty: "Албан ёсны дистрибьютерийн 6 сарын баталгаа",
      sourceUrl: `${SHOP_URL}/products/${merged.category_id || 136596}/${id}`,
    });
  });

  // Sort newest / in-stock first
  products.sort((a, b) => {
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const categories = CATEGORY_DEFS.map((c) => {
    const allC = products.filter((p) => p.categorySlug === c.slug);
    const inStockC = allC.filter((p) => p.inStock);
    const repProd = inStockC[0] || allC[0];
    return {
      slug: c.slug,
      enName: c.enName,
      mnName: c.mnName,
      description: c.desc,
      sceneImage: c.scene,
      representativeImage: repProd?.thumbnail || c.scene,
      totalCount: allC.length,
      inStockCount: inStockC.length,
    };
  });

  const catalog = {
    generatedAt: new Date().toISOString(),
    source: SHOP_URL,
    shop: {
      id: SHOP_ID,
      name: "WiWU Mongolia",
      distributor: '"Алимны хальс" дэлгүүр — Бэст Бизнес ХХК',
      phone: "99990031",
      email: "sales@wiwu.mn",
      facebook: "https://www.facebook.com/Mongolianwiwu",
      instagram: "https://www.instagram.com/wiwu_mongolia/",
      logo: logoLocal || "/images/scenes/hero-wiwu-desktop.webp",
      about: aboutBody,
      aboutImage,
      location: {
        lat: 47.921015736264,
        lng: 106.90587759018,
        mapUrl: "https://www.google.com/maps?q=47.921015736264,106.90587759018",
        embedUrl: "https://maps.google.com/maps?q=47.921015736264,106.90587759018&z=16&output=embed",
      },
      branches: [
        { id: "branch-1", name: "Салбар 1 — Компьютер Ланд", address: "Компьютер ланд төв, 1 давхар, 110 тоот" },
        { id: "branch-2", name: "Салбар 2 — Тэди төв", address: "Тэди төв, 3 давхар, 36 тоот" },
        { id: "branch-3", name: "Салбар 3 — Мишээл Venice Mall", address: "Мишээл төв, Venice Mall, G42 тоот" },
      ],
      deliveryRule: cleanText(shop.delivery_rule || "").replace(/88005802/g, "99990031"),
      paymentRule: cleanText(shop.payment_rule || ""),
    },
    stats: {
      totalProducts: products.length,
      inStockProducts: products.filter((p) => p.inStock).length,
      soldOutProducts: products.filter((p) => !p.inStock).length,
      onSaleProducts: products.filter((p) => p.inStock && p.discountPercent > 0).length,
      faqCount: faqItems.length,
    },
    categories,
    faqs: faqItems,
    products,
  };

  fs.writeFileSync(path.join(DATA_DIR, "catalog.json"), JSON.stringify(catalog, null, 2), "utf8");
  console.log("\n=== WIWU IMPORT COMPLETE ===");
  console.log("Stats:", catalog.stats);
  console.log("Categories:", categories.map((c) => `${c.mnName}: ${c.inStockCount}/${c.totalCount}`).join(" | "));
  console.log("FAQs:", faqItems.map((f) => f.question).join(" | "));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
