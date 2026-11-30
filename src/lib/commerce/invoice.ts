import { getSettings } from "@/lib/commerce/pricing"
import { toStorefrontSettings, type StorefrontSettings } from "@/lib/storefront-settings"

export type InvoiceLine = {
  sku: string
  name: string
  quantity: number
  unitPrice: number
  lineGross: number
  lineDiscount: number
  lineNet: number
}

export type InvoicePayload = {
  invoiceNumber: string
  orderNumber: string
  issuedAt: string
  orderDate: string
  seller: {
    storeName: string
    legalName: string
    email: string
    phone: string
    address: string
    gst: string
    hours: string
  }
  billTo: {
    name: string
    email: string
    phone: string
    line1: string
    line2: string
    city: string
    state: string
    pincode: string
    country: string
  }
  lines: InvoiceLine[]
  subtotal: number
  discount: number
  couponCode: string
  shippingFee: number
  tax: number
  taxPercent: number
  total: number
  paymentMethod: "cod" | "razorpay" | string
  paymentStatus: string
  paymentId: string
  amountPaid: number
  amountDue: number
  status: string
  notes: string
  cancelled: boolean
  refunded: boolean
}

type OrderLike = {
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
    sku?: string | null
    name?: string | null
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
  razorpayPaymentId?: string | null
  createdAt?: Date | string | null
  paidAt?: Date | string | null
}

function isoDate(value?: Date | string | null) {
  if (!value) return new Date().toISOString()
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function allocateDiscount(
  lines: { sku?: string | null; name?: string | null; price?: number | null; quantity?: number | null }[],
  discount: number,
  subtotal: number,
): InvoiceLine[] {
  const mapped = lines.map((line) => {
    const quantity = Math.max(0, line.quantity ?? 0)
    const unitPrice = Math.max(0, line.price ?? 0)
    const lineGross = unitPrice * quantity
    return {
      sku: (line.sku || "—").trim() || "—",
      name: (line.name || "Item").trim() || "Item",
      quantity,
      unitPrice,
      lineGross,
      lineDiscount: 0,
      lineNet: lineGross,
    }
  })
  if (discount <= 0 || subtotal <= 0) return mapped

  let remaining = Math.min(discount, subtotal)
  return mapped.map((line, i) => {
    const share =
      i === mapped.length - 1
        ? remaining
        : Math.min(remaining, Math.round((discount * line.lineGross) / subtotal))
    remaining = Math.max(0, remaining - share)
    return { ...line, lineDiscount: share, lineNet: Math.max(0, line.lineGross - share) }
  })
}

export function buildInvoice(order: OrderLike, settings: StorefrontSettings): InvoicePayload {
  const subtotal = Math.max(0, order.subtotal ?? order.total ?? 0)
  const discount = Math.min(Math.max(0, order.discount ?? 0), subtotal)
  const shippingFee = Math.max(0, order.shippingFee ?? 0)
  const tax = Math.max(0, order.tax ?? 0)
  const afterDiscount = Math.max(0, subtotal - discount)
  const taxPercent =
    tax > 0 && afterDiscount > 0 ? Math.round((tax * 1000) / afterDiscount) / 10 : settings.taxPercent || 0
  const ship = order.shipping ?? {}
  const shipName = ship.name ?? ""
  const shipPhone = ship.phone ?? ""
  const shipLine1 = ship.line1 ?? ""
  const shipLine2 = ship.line2 ?? ""
  const shipCity = ship.city ?? ""
  const shipState = ship.state ?? ""
  const shipPincode = ship.pincode ?? ""
  const shipCountry = ship.country ?? "India"
  const paid =
    order.paymentStatus === "paid" || (order.paymentMethod === "cod" && order.status === "delivered")
  const refunded = order.paymentStatus === "refunded" || order.status === "refunded"
  const cancelled = order.status === "cancelled"
  const total = Math.max(0, order.total ?? afterDiscount + shippingFee + tax)

  return {
    invoiceNumber: `INV-${order.orderNumber}`,
    orderNumber: order.orderNumber,
    issuedAt: isoDate(order.paidAt || order.createdAt),
    orderDate: isoDate(order.createdAt),
    seller: {
      storeName: settings.storeName,
      legalName: settings.legalName || settings.storeName,
      email: settings.supportEmail,
      phone: settings.supportPhone,
      address: settings.address,
      gst: settings.gst,
      hours: settings.hours,
    },
    billTo: {
      name: shipName || order.name,
      email: order.email,
      phone: shipPhone || order.phone || "",
      line1: shipLine1,
      line2: shipLine2,
      city: shipCity,
      state: shipState,
      pincode: shipPincode,
      country: shipCountry || "India",
    },
    lines: allocateDiscount(order.lines ?? [], discount, subtotal),
    subtotal,
    discount,
    couponCode: (order.couponCode || "").trim().toUpperCase(),
    shippingFee,
    tax,
    taxPercent,
    total,
    paymentMethod: order.paymentMethod || "razorpay",
    paymentStatus: order.paymentStatus || "pending",
    paymentId: order.razorpayPaymentId || "",
    amountPaid: paid && !refunded ? total : 0,
    amountDue: paid || refunded || cancelled ? 0 : total,
    status: order.status,
    notes: settings.footerNote,
    cancelled,
    refunded,
  }
}

export async function invoiceFromOrder(order: OrderLike) {
  const doc = await getSettings()
  const raw = typeof doc.toObject === "function" ? doc.toObject() : doc
  return buildInvoice(order, toStorefrontSettings(raw as Record<string, unknown>))
}
