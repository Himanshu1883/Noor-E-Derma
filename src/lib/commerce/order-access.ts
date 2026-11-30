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
