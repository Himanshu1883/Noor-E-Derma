import { formatINR } from "@/lib/format"
import { SITE_ORIGIN } from "@/lib/seo"
import { ctaButton, emailLayout, esc } from "@/lib/email/html"

export type OrderMailKind =
  | "awaiting_payment"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"

export type OrderMailSource = {
  orderNumber: string
  email: string
  phone?: string | null
  name: string
  shipping?: {
    name?: string | null
    phone?: string | null
    line1?: string | null
    line2?: string | null
    city?: string | null
    state?: string | null
    pincode?: string | null
    country?: string | null
  } | null
  lines?: {
    name?: string | null
    sku?: string | null
    price?: number | null
    quantity?: number | null
  }[] | null
  subtotal?: number | null
  discount?: number | null
  shippingFee?: number | null
  tax?: number | null
  total: number
  couponCode?: string | null
  status: string
  paymentStatus?: string | null
  paymentMethod?: string | null
  trackingNumber?: string | null
  carrier?: string | null
  trackingUrl?: string | null
  cancelReason?: string | null
}

const COPY: Record<
  OrderMailKind,
  { subject: (n: string) => string; eyebrow: string; title: string; intro: string; preheader: string }
> = {
  awaiting_payment: {
    subject: (n) => `Complete payment for ${n} — NOOR E DERMA`,
    eyebrow: "Payment pending",
    title: "Your bag is reserved",
    intro:
      "We have held your ritual while you finish paying online. If payment does not complete, this reservation will lapse and the items return to the shop.",
    preheader: "Finish payment to confirm your NOOR E DERMA order.",
  },
  confirmed: {
    subject: (n) => `Order confirmed ${n} — NOOR E DERMA`,
    eyebrow: "Order confirmed",
    title: "Thank you. Your glow is on its way.",
    intro:
      "We have confirmed your order. Your invoice is attached to this email. We will write again when the parcel is packed and when it ships.",
    preheader: "Your NOOR E DERMA order is confirmed. Invoice attached.",
  },
  packed: {
    subject: (n) => `Packed ${n} — NOOR E DERMA`,
    eyebrow: "Packed",
    title: "Your ritual is packed",
    intro: "Your order is packed and waiting for the courier. Tracking will follow as soon as the parcel leaves us.",
    preheader: "Your NOOR E DERMA order is packed and ready to leave us.",
  },
  shipped: {
    subject: (n) => `Shipped ${n} — NOOR E DERMA`,
    eyebrow: "Shipped",
    title: "Your parcel has left us",
    intro: "Your order is with the courier. Use the tracking details below, or Track order on the shop with your order ID and checkout phone.",
    preheader: "Your NOOR E DERMA parcel is on the way.",
  },
  delivered: {
    subject: (n) => `Delivered ${n} — NOOR E DERMA`,
    eyebrow: "Delivered",
    title: "Light, returned.",
    intro:
      "Your order has been marked delivered. Follow the pack, patch-test if you have sensitive skin, and wear sunscreen in the day after Tan Eraser.",
    preheader: "Your NOOR E DERMA order has been delivered.",
  },
  cancelled: {
    subject: (n) => `Cancelled ${n} — NOOR E DERMA`,
    eyebrow: "Cancelled",
    title: "This order was cancelled",
    intro: "This order is no longer being fulfilled. If you still want the ritual, you can place a new order from the shop.",
    preheader: "Your NOOR E DERMA order was cancelled.",
  },
  refunded: {
    subject: (n) => `Refund ${n} — NOOR E DERMA`,
    eyebrow: "Refunded",
    title: "A refund has been issued",
    intro:
      "A refund for this order has been processed. Online payments typically return to the original method in 5–7 business days, depending on your bank.",
    preheader: "A refund has been issued for your NOOR E DERMA order.",
  },
}

function paymentLine(order: OrderMailSource) {
  if (order.paymentMethod === "cod") {
    return order.paymentStatus === "paid"
      ? "Cash on Delivery — collected"
      : "Cash on Delivery — please keep the invoice amount ready for the courier."
  }
  if (order.paymentStatus === "paid") return "Paid online (Razorpay)"
  if (order.paymentStatus === "refunded") return "Refunded"
  return "Online payment"
}

function addressBlock(order: OrderMailSource) {
  const s = order.shipping ?? {}
  const lines = [
    s.name || order.name,
    s.line1,
    s.line2,
    [s.city, s.state, s.pincode].filter(Boolean).join(", "),
    s.country || "India",
    s.phone || order.phone,
  ].filter(Boolean) as string[]
  return lines.map((line) => esc(line)).join("<br/>")
}

function itemsTable(order: OrderMailSource) {
  const rows = (order.lines ?? [])
    .map((line) => {
      const qty = line.quantity ?? 1
      const price = line.price ?? 0
      return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #efe2c6;font-size:14px;">
          <strong>${esc(line.name || "Item")}</strong>
          ${line.sku ? `<div style="font-size:12px;color:#6b5a3a;">SKU ${esc(line.sku)}</div>` : ""}
          <div style="font-size:12px;color:#6b5a3a;">Qty ${qty}</div>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #efe2c6;font-size:14px;white-space:nowrap;">${esc(formatINR(price * qty))}</td>
      </tr>`
    })
    .join("")

  const discount = order.discount ?? 0
  const shipping = order.shippingFee ?? 0
  const tax = order.tax ?? 0
  const coupon = (order.couponCode || "").trim().toUpperCase()
  const totals = [
    ["Subtotal", formatINR(order.subtotal ?? order.total)],
    discount > 0 ? [coupon ? `Coupon ${coupon}` : "Discount", `−${formatINR(discount)}`] : ["Discount", formatINR(0)],
    ["Shipping", shipping > 0 ? formatINR(shipping) : "Free"],
    tax > 0 ? ["Tax", formatINR(tax)] : null,
    ["Total", formatINR(order.total)],
  ].filter(Boolean) as [string, string][]

  const totalRows = totals
    .map(([label, value], i) => {
      const last = i === totals.length - 1
      return `<tr>
        <td style="padding:6px 0;font-size:${last ? "15px" : "13px"};color:${last ? "#2e2210" : "#6b5a3a"};"><strong>${last ? esc(label) : esc(label)}</strong></td>
        <td align="right" style="padding:6px 0;font-size:${last ? "15px" : "13px"};">${esc(value)}</td>
      </tr>`
    })
    .join("")

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 8px;">
    ${rows}
    <tr><td colspan="2" style="padding-top:10px;"></td></tr>
    ${totalRows}
  </table>`
}

export function orderMailKindFromStatus(status: string): OrderMailKind | null {
  switch (status) {
    case "pending_payment":
      return "awaiting_payment"
    case "paid":
    case "confirmed":
      return "confirmed"
    case "packed":
      return "packed"
    case "shipped":
      return "shipped"
    case "delivered":
      return "delivered"
    case "cancelled":
      return "cancelled"
    case "refunded":
      return "refunded"
    default:
      return null
  }
}

export function buildOrderEmail(order: OrderMailSource, kind: OrderMailKind) {
  const copy = COPY[kind]
  const trackUrl = `${SITE_ORIGIN}/track-order?order=${encodeURIComponent(order.orderNumber)}`
  const extra: string[] = []

  if (kind === "confirmed" && order.paymentMethod === "cod") {
    extra.push(
      `<p>This is a Cash on Delivery order. Please keep <strong>${esc(formatINR(order.total))}</strong> ready when the courier arrives. Your tax invoice is attached as a PDF.</p>`,
    )
  } else if (kind === "confirmed") {
    extra.push(`<p>Payment is received. Your tax invoice is attached as a PDF — keep it for your records and for any replacement request.</p>`)
  }

  if (kind === "shipped") {
    const bits = [order.carrier, order.trackingNumber].filter(Boolean).join(" · ")
    if (bits) extra.push(`<p><strong>Tracking:</strong> ${esc(bits)}</p>`)
    if (order.trackingUrl) {
      extra.push(`<p><a href="${esc(order.trackingUrl)}" style="color:#8a6212;">Open courier tracking</a></p>`)
    }
  }

  if (kind === "cancelled" && order.cancelReason) {
    extra.push(`<p><strong>Reason:</strong> ${esc(order.cancelReason)}</p>`)
  }

  const body = `
    <p>Hello ${esc(order.name.split(" ")[0] || "there")},</p>
    <p>${esc(copy.intro)}</p>
    ${extra.join("")}
    <p style="margin:18px 0 6px;letter-spacing:.18em;text-transform:uppercase;font-size:11px;color:#8a6212;">Order ${esc(order.orderNumber)}</p>
    <p style="margin:0 0 4px;font-size:13px;color:#6b5a3a;">${esc(paymentLine(order))}</p>
    ${itemsTable(order)}
    <p style="margin:16px 0 4px;letter-spacing:.18em;text-transform:uppercase;font-size:11px;color:#8a6212;">Deliver to</p>
    <p style="margin:0;">${addressBlock(order)}</p>
    ${ctaButton(trackUrl, "Track order")}
    <p style="font-size:13px;color:#6b5a3a;">Questions? Write to us from the shop or reply to this email. We reply in business hours.</p>
  `

  return {
    subject: copy.subject(order.orderNumber),
    html: emailLayout({
      preheader: copy.preheader,
      eyebrow: copy.eyebrow,
      title: copy.title,
      body,
    }),
    attachInvoice: kind === "confirmed",
  }
}
