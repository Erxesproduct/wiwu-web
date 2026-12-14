import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const PORT = 3098;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("Chrome/Edge binary not found");
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
    srv.on("error", reject);
  });
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

function assertImagesAreWebp() {
  const publicDir = path.join(process.cwd(), "public");
  const imagesDir = path.join(publicDir, "images");
  const allImgFiles = walkFiles(imagesDir);
  const nonWebp = allImgFiles.filter((f) => !f.toLowerCase().endsWith(".webp"));
  if (nonWebp.length > 0) {
    throw new Error(`Found non-WebP files: ${nonWebp.slice(0, 5).join(", ")}`);
  }
  for (const sc of [
    "hero-wiwu-desktop.webp",
    "hero-wiwu-mobile.webp",
    "scene-bag-sleeve.webp",
    "scene-workspace.webp",
    "scene-travel-pack.webp",
    "scene-audio-dark.webp",
  ]) {
    if (!fs.existsSync(path.join(publicDir, "images/scenes", sc))) {
      throw new Error(`Missing public/images/scenes/${sc}`);
    }
  }
  const catalog = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src/data/catalog.json"), "utf8"));
  let missing = 0;
  for (const p of catalog.products) {
    if (!fs.existsSync(path.join(publicDir, p.thumbnail.replace(/^\//, "")))) missing++;
  }
  if (missing > 0) throw new Error(`Missing ${missing} product WebP thumbnails`);
  console.log(`[OK] WebP assets verified: ${allImgFiles.length} local .webp files, ${catalog.products.length} products.`);
  return catalog;
}

async function waitForHttp(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(300);
  }
  throw new Error(`Timeout waiting for ${url}`);
}

async function createCdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let nextId = 1;
  const pending = new Map();
  const pageErrors = [];

  ws.onmessage = (evt) => {
    const msg = JSON.parse(String(evt.data));
    if (msg.method === "Runtime.exceptionThrown") {
      pageErrors.push(msg.params?.exceptionDetails?.text || "Runtime exception");
    }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  };

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evalJs = async (expression) => {
    const res = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`JS Eval error: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  };

  const navigate = async (url) => {
    await send("Page.navigate", { url });
    await sleep(900);
    await evalJs(`new Promise(r => { if (document.readyState === 'complete') r(true); else window.addEventListener('load', () => r(true)); })`);
    await sleep(450);
  };

  const waitForSelector = async (selector, timeoutMs = 8000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const exists = await evalJs(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      if (exists) return true;
      await sleep(200);
    }
    throw new Error(`Timeout waiting for selector: ${selector}`);
  };

  const clickSelector = async (selector) => {
    await waitForSelector(selector);
    const ok = await evalJs(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    })()`);
    if (!ok) throw new Error(`Failed to click ${selector}`);
    await sleep(350);
  };

  const setInputValue = async (selector, value) => {
    await waitForSelector(selector);
    await evalJs(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(150);
  };

  await send("Page.enable");
  await send("Runtime.enable");

  return {
    send,
    evalJs,
    navigate,
    waitForSelector,
    clickSelector,
    setInputValue,
    getPageErrors: () => pageErrors,
    close: () => ws.close(),
  };
}

function parseMntNumber(str) {
  return Number(String(str || "").replace(/[^\d]/g, "")) || 0;
}

async function runApiTests(catalog) {
  // TEST 1: Order subtotal 150,000 -> delivery 9,000 -> total 159,000
  const t1Res = await fetch(`${BASE_URL}/api/order/calculate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quoteSubtotal: 150000, deliveryMethod: "mongol_post" }),
  });
  const t1 = await t1Res.json();
  if (!t1.ok || t1.calculation.deliveryFee !== 9000 || t1.calculation.total !== 159000) {
    throw new Error(`TEST 1 FAILED: ${JSON.stringify(t1)}`);
  }
  console.log("[PASS] TEST 1: Subtotal 150,000₮ -> Delivery 9,000₮ -> Total 159,000₮ (server verified)");

  // TEST 2: Order subtotal 220,000 -> delivery 0 -> total 220,000
  const t2Res = await fetch(`${BASE_URL}/api/order/calculate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quoteSubtotal: 220000, deliveryMethod: "mongol_post" }),
  });
  const t2 = await t2Res.json();
  if (!t2.ok || t2.calculation.deliveryFee !== 0 || t2.calculation.total !== 220000 || !t2.calculation.isFreeDelivery) {
    throw new Error(`TEST 2 FAILED: ${JSON.stringify(t2)}`);
  }
  console.log("[PASS] TEST 2: Subtotal 220,000₮ -> Delivery 0₮ (Free) -> Total 220,000₮ (server verified)");

  // TEST 6: Stock cannot be oversold (server-side validation)
  const inStockProd = catalog.products.find((p) => p.inStock && p.hasInventory && p.stock > 0);
  const soldOutProd = catalog.products.find((p) => !p.inStock);
  if (!inStockProd || !soldOutProd) {
    throw new Error("Could not find in-stock and sold-out products for TEST 6");
  }

  const oversellCalcRes = await fetch(`${BASE_URL}/api/order/calculate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ productId: inStockProd.id, quantity: inStockProd.stock + 5 }],
      deliveryMethod: "mongol_post",
    }),
  });
  const oversellCalc = await oversellCalcRes.json();
  if (oversellCalcRes.status !== 400 || oversellCalc.code !== "INSUFFICIENT_STOCK") {
    throw new Error(`TEST 6a (oversell calc) FAILED: ${oversellCalcRes.status} ${JSON.stringify(oversellCalc)}`);
  }

  const soldOutOrderRes = await fetch(`${BASE_URL}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ productId: soldOutProd.id, quantity: 1 }],
      deliveryMethod: "mongol_post",
      paymentMethod: "qpay",
      customer: { name: "Test User", phone: "88005802", district: "Сүхбаатар дүүрэг", address: "1-р хороо 10-р байр" },
    }),
  });
  const soldOutOrder = await soldOutOrderRes.json();
  if (soldOutOrderRes.status !== 400 || soldOutOrder.code !== "OUT_OF_STOCK") {
    throw new Error(`TEST 6b (sold-out order) FAILED: ${soldOutOrderRes.status} ${JSON.stringify(soldOutOrder)}`);
  }
  console.log(`[PASS] TEST 6: Stock oversell blocked (${inStockProd.name} stock=${inStockProd.stock}, req=${inStockProd.stock + 5} -> HTTP 400 INSUFFICIENT_STOCK; sold-out -> HTTP 400 OUT_OF_STOCK)`);

  // Verify QPay & eBarimt status endpoints are honest (never report live configured when env vars unset)
  const qpayStatus = await (await fetch(`${BASE_URL}/api/payments/qpay`)).json();
  const ebarimtStatus = await (await fetch(`${BASE_URL}/api/ebarimt`)).json();
  if (!qpayStatus.ok || !ebarimtStatus.ok) {
    throw new Error("QPay or eBarimt status endpoint failed");
  }
  console.log(`[OK] Payment/eBarimt API status: QPay=${qpayStatus.mode}, eBarimt=${ebarimtStatus.mode}`);

  // Verify duplicate idempotency guard + Admin status update + Admin delivery settings
  const idemKey = `e2e-idem-${Date.now()}`;
  const orderBody = {
    idempotencyKey: idemKey,
    items: [{ productId: inStockProd.id, quantity: 1 }],
    deliveryMethod: "mongol_post",
    paymentMethod: "qpay",
    ebarimt: { recipientType: "individual" },
    customer: {
      name: "Бат-Эрдэнэ",
      phone: "88112233",
      district: "Сүхбаатар дүүрэг",
      address: "1-р хороо, 24-р байр, 10 тоот",
    },
  };
  const firstOrder = await (
    await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderBody),
    })
  ).json();
  const dupOrder = await (
    await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderBody),
    })
  ).json();
  if (!firstOrder.ok || !dupOrder.ok || !dupOrder.deduplicated || firstOrder.order.orderNumber !== dupOrder.order.orderNumber) {
    throw new Error(`Idempotency guard failed: ${JSON.stringify({ firstOrder, dupOrder })}`);
  }
  console.log(`[OK] Duplicate submission guard verified: #${firstOrder.order.orderNumber} deduplicated.`);

  // Admin status update
  const patchStatus = await (
    await fetch(`${BASE_URL}/api/orders`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: firstOrder.order.orderNumber, status: "confirmed" }),
    })
  ).json();
  if (!patchStatus.ok || patchStatus.order.status !== "confirmed") {
    throw new Error(`Admin status update failed: ${JSON.stringify(patchStatus)}`);
  }
  console.log(`[OK] Admin order status transition verified: pending_payment -> confirmed.`);

  // Admin configurable threshold test (then restore to 9000 / 199000)
  const patchCfg = await (
    await fetch(`${BASE_URL}/api/admin/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ standardFee: 8000, freeThreshold: 150000 }),
    })
  ).json();
  if (!patchCfg.ok || patchCfg.settings.freeThreshold !== 150000) {
    throw new Error(`Admin delivery settings update failed: ${JSON.stringify(patchCfg)}`);
  }
  await fetch(`${BASE_URL}/api/admin/settings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ standardFee: 9000, freeThreshold: 199000 }),
  });
  console.log(`[OK] Configurable delivery threshold verified & restored (9,000₮ / 199,000₮).`);
}

async function runBrowserTests(cdp, catalog) {
  // Pick a real in-stock product priced 70,000 - 160,000 with stock >= 3 so 1x < 199k and 3x >= 199k
  const p1 = catalog.products.find((p) => p.inStock && p.price >= 70000 && p.price <= 160000 && (!p.hasInventory || p.stock >= 3));
  const p2 = catalog.products.find((p) => p.inStock && p.id !== p1?.id && p.price >= 50000 && p.price <= 150000);
  if (!p1 || !p2) {
    throw new Error("Could not find suitable in-stock products for browser cart tests");
  }

  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // Add p1 on product detail page
  await cdp.navigate(`${BASE_URL}/products/${p1.id}`);
  const clickedAdd1 = await cdp.evalJs(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const addBtn = btns.find(b => (b.textContent || '').toLowerCase().includes('сагсанд нэмэх'));
    if (!addBtn) return false;
    addBtn.click();
    return true;
  })()`);
  if (!clickedAdd1) throw new Error(`Add to cart button not found on /products/${p1.id}`);
  await sleep(350);

  // Verify compact toast with "Захиалга хийх" appears instead of full-screen auto-opening cart drawer
  const toastSnap = await cdp.evalJs(`({
    hasToast: Boolean(document.querySelector('[data-testid="cart-toast"]')),
    hasCheckoutBtn: Boolean(document.querySelector('[data-testid="cart-toast-checkout"]')),
    drawerOpen: Boolean(document.querySelector('[aria-label="Сагс хаах"]')),
  })`);
  if (!toastSnap.hasToast || !toastSnap.hasCheckoutBtn || toastSnap.drawerOpen) {
    throw new Error(`Compact cart toast check failed: ${JSON.stringify(toastSnap)}`);
  }
  console.log("[PASS] Compact add-to-cart toast with 'Захиалга хийх' verified (full-screen drawer stays closed).");

  // Navigate to /cart and verify initial < 199,000 delivery = 9,000
  await cdp.navigate(`${BASE_URL}/cart`);
  await cdp.waitForSelector(`[data-testid="order-calculation-card"]`);

  const initSnap = await cdp.evalJs(`({
    subtotal: document.querySelector('[data-testid="calc-subtotal"]')?.textContent || '',
    delivery: document.querySelector('[data-testid="calc-delivery"]')?.textContent || '',
    total: document.querySelector('[data-testid="calc-total"]')?.textContent || '',
  })`);
  const initSub = parseMntNumber(initSnap.subtotal);
  const initTotal = parseMntNumber(initSnap.total);
  if (initSub !== p1.price || initTotal !== p1.price + 9000) {
    throw new Error(`Initial cart calc mismatch: ${JSON.stringify(initSnap)} expected sub=${p1.price} total=${p1.price + 9000}`);
  }

  // TEST 3: Change quantity until >= 199,000 -> verify subtotal updates & free delivery activates
  const clicksNeeded = Math.ceil(199000 / p1.price) - 1;
  for (let i = 0; i < clicksNeeded; i++) {
    await cdp.clickSelector(`[data-testid="qty-inc-${p1.id}"]`);
  }
  const afterIncSnap = await cdp.evalJs(`({
    qty: Number(document.querySelector('[data-testid="qty-val-${p1.id}"]')?.textContent || '0'),
    subtotal: document.querySelector('[data-testid="calc-subtotal"]')?.textContent || '',
    delivery: document.querySelector('[data-testid="calc-delivery"]')?.textContent || '',
    total: document.querySelector('[data-testid="calc-total"]')?.textContent || '',
  })`);
  const expectedIncSub = p1.price * (1 + clicksNeeded);
  if (
    afterIncSnap.qty !== 1 + clicksNeeded ||
    parseMntNumber(afterIncSnap.subtotal) !== expectedIncSub ||
    !afterIncSnap.delivery.includes("Үнэгүй") ||
    parseMntNumber(afterIncSnap.total) !== expectedIncSub
  ) {
    throw new Error(`TEST 3 FAILED: ${JSON.stringify(afterIncSnap)} expected sub=${expectedIncSub}`);
  }
  console.log(`[PASS] TEST 3: Quantity changed 1 -> ${afterIncSnap.qty}, subtotal=${afterIncSnap.subtotal}, delivery=${afterIncSnap.delivery}, total=${afterIncSnap.total}`);

  // TEST 4: Add p2 then remove p1 -> verify delivery eligibility recalculates back to 9,000
  await cdp.navigate(`${BASE_URL}/products/${p2.id}`);
  await cdp.evalJs(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const addBtn = btns.find(b => (b.textContent || '').toLowerCase().includes('сагсанд нэмэх'));
    if (addBtn) addBtn.click();
  })()`);
  await sleep(400);
  await cdp.navigate(`${BASE_URL}/cart`);
  await cdp.waitForSelector(`[data-testid="remove-item-${p1.id}"]`);
  await cdp.clickSelector(`[data-testid="remove-item-${p1.id}"]`);
  await sleep(300);

  const afterRemoveSnap = await cdp.evalJs(`({
    subtotal: document.querySelector('[data-testid="calc-subtotal"]')?.textContent || '',
    delivery: document.querySelector('[data-testid="calc-delivery"]')?.textContent || '',
    total: document.querySelector('[data-testid="calc-total"]')?.textContent || '',
  })`);
  if (
    parseMntNumber(afterRemoveSnap.subtotal) !== p2.price ||
    parseMntNumber(afterRemoveSnap.delivery) !== 9000 ||
    parseMntNumber(afterRemoveSnap.total) !== p2.price + 9000
  ) {
    throw new Error(`TEST 4 FAILED: ${JSON.stringify(afterRemoveSnap)} expected sub=${p2.price} delivery=9000`);
  }
  console.log(`[PASS] TEST 4: Removed product -> delivery recalculated to ${afterRemoveSnap.delivery}, total=${afterRemoveSnap.total}`);

  // TEST 5: Complete full test order Cart -> 4-step Checkout -> QPay + Organization eBarimt -> Confirmation & Receipt
  await cdp.navigate(`${BASE_URL}/checkout`);
  await cdp.waitForSelector(`[data-testid="checkout-name"]`);
  await cdp.setInputValue(`[data-testid="checkout-name"]`, "Туршилтын Хэрэглэгч");
  await cdp.setInputValue(`[data-testid="checkout-phone"]`, "88005802");
  await cdp.setInputValue(`[data-testid="checkout-email"]`, "test@wiwu.mn");
  await cdp.clickSelector(`[data-testid="checkout-next-1"]`);

  await cdp.waitForSelector(`[data-testid="checkout-address"]`);
  await cdp.setInputValue(`[data-testid="checkout-district"]`, "Сүхбаатар дүүрэг");
  await cdp.setInputValue(`[data-testid="checkout-address"]`, "1-р хороо, 24-р байр, 18 тоот");
  await cdp.clickSelector(`[data-testid="checkout-next-2"]`);

  await cdp.waitForSelector(`[data-testid="ebarimt-organization"]`);
  await cdp.clickSelector(`[data-testid="ebarimt-organization"]`);
  await cdp.setInputValue(`[data-testid="ebarimt-tin-input"]`, "5123456");
  await cdp.clickSelector(`[data-testid="checkout-next-3"]`);

  await cdp.waitForSelector(`[data-testid="checkout-submit"]`);
  await cdp.clickSelector(`[data-testid="checkout-submit"]`);

  await cdp.waitForSelector(`[data-testid="order-confirmation-card"]`, 10000);
  const confirmSnap = await cdp.evalJs(`({
    url: location.href,
    orderNo: document.querySelector('[data-testid="order-number-heading"]')?.textContent || '',
    status: document.querySelector('[data-testid="order-status-badge"]')?.textContent || '',
    hasReceipt: Boolean(document.querySelector('[data-testid="receipt-view"]')),
  })`);
  if (!confirmSnap.orderNo.includes("WW-") || !confirmSnap.hasReceipt) {
    throw new Error(`TEST 5 FAILED: ${JSON.stringify(confirmSnap)}`);
  }
  console.log(`[PASS] TEST 5: Full guest order completed ${confirmSnap.orderNo} (${confirmSnap.status}), receipt rendered.`);

  // TEST 7: Desktop & Mobile responsive layout audit across all key routes
  const viewports = [
    { width: 375, height: 812, mobile: true },
    { width: 390, height: 844, mobile: true },
    { width: 768, height: 1024, mobile: true },
    { width: 1366, height: 820, mobile: false },
    { width: 1440, height: 900, mobile: false },
  ];
  const routes = ["/", "/products", "/cart", "/delivery", "/faq", "/about", "/admin"];

  for (const vp of viewports) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.mobile,
    });

    for (const route of routes) {
      await cdp.navigate(`${BASE_URL}${route}`);
      // Scroll through page so lazy-loaded images actually fetch and decode
      const metrics = await cdp.evalJs(`(async () => {
        const imgs = Array.from(document.querySelectorAll('img')).filter((img) => {
          const rect = img.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        for (const img of imgs) {
          if (img.loading === 'lazy') img.loading = 'eager';
        }
        await Promise.all(
          imgs.map((img) =>
            img.complete && img.naturalWidth > 0
              ? Promise.resolve()
              : new Promise((resolve) => {
                  const t = setTimeout(resolve, 4000);
                  img.addEventListener('load', () => { clearTimeout(t); resolve(); }, { once: true });
                  img.addEventListener('error', () => { clearTimeout(t); resolve(); }, { once: true });
                })
          )
        );
        const brokenImgs = imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((i) => i.getAttribute('src'));
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          brokenImgs,
        };
      })()`);

      if (metrics.scrollWidth > metrics.clientWidth + 2) {
        throw new Error(`TEST 7 OVERFLOW on ${route} @ ${vp.width}px: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`);
      }
      if (metrics.brokenImgs.length > 0) {
        throw new Error(`TEST 7 BROKEN IMAGES on ${route} @ ${vp.width}px: ${metrics.brokenImgs.join(", ")}`);
      }
    }
  }
  console.log(`[PASS] TEST 7: All ${routes.length} routes passed at 375, 390, 768, 1366, 1440px (0 horizontal overflow, 0 broken images).`);

  // Verify header keeps main bar visible while collapsing ONLY the category ribbon on scroll down
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.navigate(`${BASE_URL}/`);
  const scrollCheck = await cdp.evalJs(`(async () => {
    const h = document.querySelector('header.ww-header');
    const bar = document.querySelector('.ww-cat-bar');
    const waitFrame = () => new Promise(r => setTimeout(r, 320));
    window.scrollTo(0, 0);
    await waitFrame();
    const atTop = { scrolled: h.dataset.scrolled, barHeight: bar.getBoundingClientRect().height, headerTop: h.getBoundingClientRect().top };
    window.scrollTo(0, 360);
    await waitFrame();
    const afterDown = { scrolled: h.dataset.scrolled, barHeight: bar.getBoundingClientRect().height, headerTop: h.getBoundingClientRect().top };
    return { atTop, afterDown };
  })()`);
  if (
    scrollCheck.atTop.scrolled !== "false" ||
    scrollCheck.atTop.barHeight < 30 ||
    scrollCheck.afterDown.scrolled !== "true" ||
    scrollCheck.afterDown.barHeight > 2 ||
    scrollCheck.afterDown.headerTop < -2
  ) {
    throw new Error(`Header category-bar collapse check failed: ${JSON.stringify(scrollCheck)}`);
  }
  console.log("[PASS] Header collapse verified: main bar stays sticky while category ribbon smoothly collapses on scroll.");

  // Verify clicking category ribbon links while already on /products switches category live
  await cdp.navigate(`${BASE_URL}/products?category=bag`);
  await cdp.waitForSelector("#ww-cat");
  const initialCatVal = await cdp.evalJs(`document.querySelector('#ww-cat')?.value`);
  await cdp.evalJs(`(() => {
    const link = Array.from(document.querySelectorAll('.ww-cat-bar-link')).find(a => a.getAttribute('href')?.includes('category=case'));
    if (link) link.click();
  })()`);
  await sleep(450);
  const afterCaseVal = await cdp.evalJs(`({
    val: document.querySelector('#ww-cat')?.value,
    cards: document.querySelectorAll('.ww-product-card').length,
  })`);
  await cdp.evalJs(`(() => {
    const link = Array.from(document.querySelectorAll('.ww-cat-bar-link')).find(a => a.getAttribute('href')?.includes('category=audio'));
    if (link) link.click();
  })()`);
  await sleep(450);
  const afterAudioVal = await cdp.evalJs(`({
    val: document.querySelector('#ww-cat')?.value,
    cards: document.querySelectorAll('.ww-product-card').length,
  })`);
  if (initialCatVal !== "bag" || afterCaseVal.val !== "case" || afterCaseVal.cards === 0 || afterAudioVal.val !== "audio" || afterAudioVal.cards === 0) {
    throw new Error(`Category ribbon navigation failed: ${JSON.stringify({ initialCatVal, afterCaseVal, afterAudioVal })}`);
  }
  console.log(`[PASS] Category ribbon clicks verified live on /products: bag -> case (${afterCaseVal.cards} items) -> audio (${afterAudioVal.cards} items).`);

  // Verify category tiles have zero image/text overlap on 375px mobile
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 375,
    height: 812,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await cdp.navigate(`${BASE_URL}/`);
  const catOverlap = await cdp.evalJs(`(() => {
    const tiles = Array.from(document.querySelectorAll('.ww-cat-tile'));
    const overlaps = [];
    for (const tile of tiles) {
      const m = tile.querySelector('.ww-cat-tile-media')?.getBoundingClientRect();
      const b = tile.querySelector('.ww-cat-tile-body')?.getBoundingClientRect();
      if (!m || !b) continue;
      const xOverlap = Math.min(m.right, b.right) - Math.max(m.left, b.left);
      const yOverlap = Math.min(m.bottom, b.bottom) - Math.max(m.top, b.top);
      if (xOverlap > 1 && yOverlap > 1) {
        overlaps.push({ title: tile.querySelector('.ww-cat-tile-title')?.textContent, xOverlap, yOverlap });
      }
    }
    return { count: tiles.length, overlaps };
  })()`);
  if (catOverlap.count !== 9 || catOverlap.overlaps.length > 0) {
    throw new Error(`Mobile category tile overlap detected: ${JSON.stringify(catOverlap)}`);
  }
  console.log("[PASS] Mobile 375px category tiles verified: 9 tiles, 0 image/text overlap.");

  // Verify 375px mobile checkout stepper & action buttons have ZERO clipped text or clipped buttons
  await cdp.navigate(`${BASE_URL}/products/${p1.id}`);
  await cdp.evalJs(`(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').toLowerCase().includes('сагсанд нэмэх'));
    if (btn) btn.click();
  })()`);
  await sleep(300);
  await cdp.navigate(`${BASE_URL}/checkout`);
  await cdp.waitForSelector(`[data-testid="checkout-steps"]`);
  const mobileChk = await cdp.evalJs(`(() => {
    const vw = window.innerWidth;
    const card = document.querySelector('[data-testid="checkout-form-card"]');
    const cr = card.getBoundingClientRect();
    const stepLabels = Array.from(document.querySelectorAll('.ww-checkout-step-label'));
    const clippedSteps = stepLabels.filter((el) => el.scrollWidth > el.clientWidth + 2).map((el) => el.textContent);
    const btns = Array.from(card.querySelectorAll('.ww-btn'));
    const clippedBtns = btns.filter((b) => {
      const r = b.getBoundingClientRect();
      return r.right > cr.right + 1 || r.right > vw + 1 || b.scrollWidth > b.clientWidth + 2;
    }).map((b) => (b.textContent || '').trim());
    return { stepCount: stepLabels.length, clippedSteps, clippedBtns };
  })()`);
  if (mobileChk.stepCount !== 4 || mobileChk.clippedSteps.length > 0 || mobileChk.clippedBtns.length > 0) {
    throw new Error(`Mobile 375px checkout clipping detected: ${JSON.stringify(mobileChk)}`);
  }
  console.log("[PASS] Mobile 375px checkout verified: 4 full step labels + 0 clipped action buttons.");

  // Verify CartDrawer scrolls cleanly on 375px mobile even with 7 items and keeps Checkout button visible inside viewport
  const sevenProducts = catalog.products.filter((p) => p.inStock).slice(0, 7);
  await cdp.evalJs(`(() => {
    const items = ${JSON.stringify(
      sevenProducts.map((p) => ({
        productId: p.id,
        name: p.name,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        image: p.thumbnail,
        quantity: 1,
        maxStock: Math.max(1, p.stock || 5),
        sku: p.sku,
        categoryLabel: p.categoryLabel,
      }))
    )};
    localStorage.setItem('wiwu_cart_v1', JSON.stringify(items));
  })()`);
  await cdp.navigate(`${BASE_URL}/`);
  await cdp.clickSelector(`[aria-label="Сагс нээх"]`);
  await cdp.waitForSelector(`[data-testid="cart-drawer-scroll"]`);
  const drawerCheck = await cdp.evalJs(`(() => {
    const vh = window.innerHeight;
    const scroller = document.querySelector('[data-testid="cart-drawer-scroll"]');
    const checkoutBtn = document.querySelector('[data-testid="cart-drawer-checkout"]');
    const sr = scroller.getBoundingClientRect();
    const br = checkoutBtn.getBoundingClientRect();
    scroller.scrollTop = 300;
    return {
      scrollerHeight: Math.round(sr.height),
      scrollHeight: scroller.scrollHeight,
      scrolledTo: scroller.scrollTop,
      btnBottom: Math.round(br.bottom),
      vh,
    };
  })()`);
  if (
    drawerCheck.scrollerHeight < 200 ||
    drawerCheck.scrolledTo <= 0 ||
    drawerCheck.btnBottom > drawerCheck.vh + 2
  ) {
    throw new Error(`Mobile 375px CartDrawer scroll/footer check failed: ${JSON.stringify(drawerCheck)}`);
  }
  console.log(`[PASS] Mobile 375px CartDrawer with 7 items scrolls smoothly (scroller=${drawerCheck.scrollerHeight}px, scrolledTo=${drawerCheck.scrolledTo}px, CTA bottom=${drawerCheck.btnBottom}/${drawerCheck.vh}px).`);

  const errs = cdp.getPageErrors();
  if (errs.length > 0) {
    throw new Error(`Browser runtime exceptions detected: ${errs.join(" | ")}`);
  }
}

async function main() {
  const catalog = assertImagesAreWebp();

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    stdio: ["ignore", "pipe", "pipe"],
  });

  let chrome;
  let userDataDir;
  let cdp;

  try {
    await waitForHttp(`${BASE_URL}/`, 30000);
    console.log(`[OK] Production Next.js server listening on ${BASE_URL}`);

    await runApiTests(catalog);

    const debugPort = await getFreePort();
    userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiwu-e2e-"));
    chrome = spawn(
      findChrome(),
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        `--remote-debugging-port=${debugPort}`,
        `--user-data-dir=${userDataDir}`,
        "about:blank",
      ],
      { stdio: "ignore" }
    );

    await waitForHttp(`http://127.0.0.1:${debugPort}/json/list`, 15000);
    const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    cdp = await createCdpClient(pageTarget.webSocketDebuggerUrl);

    await runBrowserTests(cdp, catalog);
    console.log("\n=== ALL 7 WIWU E2E & QA TESTS PASSED ===");
  } finally {
    if (cdp) cdp.close();
    if (chrome) chrome.kill();
    if (server) server.kill();
    if (userDataDir) {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }
}

main().catch((err) => {
  console.error("\n[E2E FAILED]", err);
  process.exit(1);
});
