import { z } from "zod"
import { ApiError, json, withHandler } from "@/lib/api"
import { markPaid } from "@/lib/commerce/orders"
import { matchesOrder, verifyWebhookSignature } from "@/lib/commerce/razorpay"
import { releaseStock } from "@/lib/commerce/inventory"
import { commerceTransaction, connectDb } from "@/lib/db"
import { Order } from "@/models/Order"

const paymentSchema = z.object({
  id: z.string().min(1),
  order_id: z.string().min(1),
  status: z.string(),
  captured: z.boolean().optional(),
  amount: z.number().int().positive(),
  currency: z.string(),
})

const refundSchema = z.object({
  id: z.string().min(1),
  payment_id: z.string().min(1),
  amount: z.number().int().positive(),
  currency: z.literal("INR"),
  status: z.enum(["processed", "failed"]),
})

async function recordRefund(refund: z.infer<typeof refundSchema>, payment?: z.infer<typeof paymentSchema>) {
  await commerceTransaction(async () => {
    const order = await Order.findOne(payment ? { razorpayOrderId: payment.order_id } : { razorpayPaymentId: refund.payment_id })
    if (!order?.razorpayOrderId) throw new ApiError(404, "Order not found")
    if (payment && (payment.id !== refund.payment_id || !matchesOrder(payment, order.razorpayOrderId, order.total))) {
      throw new ApiError(409, "Refund payment details require review")
    }

    const existing = order.refunds.find((entry) => entry.refundId === refund.id)
    if (existing) {
      if (existing.amountPaise !== refund.amount || existing.paymentId !== refund.payment_id) {
        throw new ApiError(409, "Refund reference requires review")
      }
      if (existing.status === "processed" || existing.status === refund.status) return
      existing.status = refund.status
    } else {
      order.refunds.push({ refundId: refund.id, paymentId: refund.payment_id, amountPaise: refund.amount, status: refund.status })
    }
    const total = Math.round(order.total * 100)
    const processed = order.refunds.reduce((sum, entry) =>
      sum + (entry.status === "processed" && entry.paymentId === refund.payment_id ? entry.amountPaise : 0), 0)
    if (processed > total || refund.amount > total) throw new ApiError(409, "Refund exceeds order total")

    // An uncaptured attempt can be auto-refunded while another attempt pays this order.
    const forSale = order.razorpayPaymentId ? order.razorpayPaymentId === refund.payment_id : payment?.captured === true
    if (forSale && processed === total && order.paymentStatus !== "refunded") {
      if (order.inventoryReserved && !order.inventoryCommitted) {
        await releaseStock(order.lines.map((line) => ({ productId: String(line.productId), quantity: line.quantity ?? 1 })),
          String(order._id), "Payment fully refunded")
        order.inventoryReserved = false
      }
      order.razorpayPaymentId = refund.payment_id
      order.paymentStatus = "refunded"
      order.status = "refunded"
      order.refundedAt = new Date()
    }
    await order.save()
  })
}

export const POST = withHandler(async (request) => {
  const raw = Buffer.from(await request.arrayBuffer())
  if (!verifyWebhookSignature(raw, request.headers.get("x-razorpay-signature") || "")) {
    throw new ApiError(400, "Invalid signature")
  }
  const event = JSON.parse(raw.toString("utf8"))
  if (event.event === "refund.processed" || event.event === "refund.failed") {
    const refund = refundSchema.parse(event.payload?.refund?.entity)
    if (event.event !== "refund." + refund.status) throw new ApiError(400, "Refund status mismatch")
    const payment = paymentSchema.optional().parse(event.payload?.payment?.entity)
    await recordRefund(refund, payment)
    return json({ ok: true })
  }
  if (event.event !== "payment.captured" && event.event !== "payment.failed") return json({ ok: true })
  const payment = paymentSchema.parse(event.payload?.payment?.entity)
  if (event.event !== "payment." + payment.status) throw new ApiError(400, "Payment status mismatch")
  await connectDb()
  const order = await Order.findOne({ razorpayOrderId: payment.order_id })
  if (!order?.razorpayOrderId) throw new ApiError(404, "Order not found")
  if (!matchesOrder(payment, order.razorpayOrderId, order.total)) throw new ApiError(409, "Payment details require review")
  if (event.event === "payment.failed") {
    await Order.updateOne({ _id: order._id }, { $addToSet: { failedPaymentIds: payment.id } })
  } else {
    await markPaid(order, payment.id)
  }
  return json({ ok: true })
})
