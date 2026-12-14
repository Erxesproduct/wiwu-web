# WiWU Mongolia — Premium Smart Tech Commerce

Official ecommerce platform for **WiWU Mongolia** (https://wiwu.mn/) — authorized distributor **"Алимны хальс" / Бэст Бизнес ХХК**.

## Stack
- Next.js 16.5 (App Router) + React 19 + TypeScript
- Server-side price, discount, delivery, and stock calculation (`/api/order/calculate`, `/api/orders`, `/api/admin/settings`)
- QPay v2 & eBarimt PosAPI 3.0 server adapters (configured strictly via environment variables)
- Local optimized WebP product & editorial photography

## Environment Variables (Configured in Vercel / erxes Admin)
```bash
# Configurable Delivery Rules (optional overrides; also configurable via /admin)
WIWU_DELIVERY_FEE=9000
WIWU_FREE_DELIVERY_THRESHOLD=199000

# QPay v2
QPAY_BASE_URL=https://merchant.qpay.mn
QPAY_USERNAME=
QPAY_PASSWORD=
QPAY_INVOICE_CODE=
QPAY_CALLBACK_URL=

# eBarimt PosAPI 3.0
EBARIMT_POSAPI_URL=
EBARIMT_MERCHANT_TIN=
EBARIMT_BRANCH_NO=001
```
