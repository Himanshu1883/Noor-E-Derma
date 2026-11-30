export function phonesMatch(orderPhone: string | undefined, given: string | undefined) {
  const expected = String(orderPhone ?? "").replace(/\D/g, "").slice(-10)
  const input = String(given ?? "").replace(/\D/g, "").slice(-10)
  return input.length >= 8 && expected === input
}

export function canIssueInvoice(order: { status?: string; paymentStatus?: string }) {
  if (order.status === "pending_payment") return false
  if (order.paymentStatus === "failed") return false
  if (order.status === "cancelled" && order.paymentStatus !== "paid") return false
  return true
}

export function invoicePreviewPath(orderNumber: string, phone?: string, from?: string) {
  const q = new URLSearchParams()
  if (phone) q.set("phone", phone)
  if (from && from.startsWith("/") && !from.startsWith("//") && !from.includes("/invoice")) {
    q.set("from", from)
  }
  const qs = q.toString()
  return `/orders/${encodeURIComponent(orderNumber)}/invoice${qs ? `?${qs}` : ""}`
}

export function invoiceApiPath(orderNumber: string, opts?: { phone?: string; preview?: boolean }) {
  const q = new URLSearchParams()
  if (opts?.phone) q.set("phone", opts.phone)
  if (opts?.preview) q.set("preview", "1")
  const qs = q.toString()
  return `/api/orders/${encodeURIComponent(orderNumber)}/invoice${qs ? `?${qs}` : ""}`
}

export function canViewOrder(opts: {
  orderUserId?: string
  orderPhone?: string
  session?: { id: string; role: string } | null
  phone?: string
}) {
  const isOwner = Boolean(opts.session && opts.orderUserId && opts.orderUserId === opts.session.id)
  const isAdmin = opts.session?.role === "admin"
  return isOwner || isAdmin || phonesMatch(opts.orderPhone, opts.phone)
}
