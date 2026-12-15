import { randomUUID } from "node:crypto"
import { after } from "next/server"
import { ApiError } from "@/lib/api"
import { connectDb } from "@/lib/db"
import { commitStock, releaseStock, undoStock } from "@/lib/commerce/inventory"
import { notifyOrder } from "@/lib/mail"
import { Coupon } from "@/models/Coupon"
import { Order, type OrderDoc } from "@/models/Order"
import { Cart } from "@/models/Cart"
import { Product } from "@/models/Product"
import { ensureTimeline } from "@/lib/commerce/tracking"

// Serialize callbacks, abandonment, refunds and admin edits on a standalone server.
// The token fences stale saves. A crashed worker's lease expires for the next delivery.
export async function withOrderUpdate<T>(id: OrderDoc["_id"] | string, work: (order: OrderDoc) => Promise<T>) {
  await connectDb()
  const token = randomUUID()
  for (let i = 0; i < 12; i++) {
    const order = await Order.findOneAndUpdate(
      { _id: id, $or: [{ processingUntil: null }, { processingUntil: { $lte: new Date() } }] },
      { $set: { processingToken: token, processingUntil: new Date(Date.now() + 300_000) }, $inc: { __v: 1 } },
      { returnDocument: "after", timestamps: false },
    )
    if (order) {
      order.$where = { processingToken: token }
      try {
        return await work(order)
      } finally {
        await Order.updateOne({ _id: id, processingToken: token }, { $unset: { processingToken: 1, processingUntil: 1 } }, { timestamps: false })
      }
    }
    if (!await Order.exists({ _id: id })) throw new ApiError(404, "Order not found")
    await new Promise(resolve => setTimeout(resolve, 150))
  }
  throw new ApiError(503, "Order update in progress. Please check again shortly.")
}

function stockLines(order: OrderDoc) {
  // Paid and free invoice rows share one inventory operation per SKU.
  const quantities = new Map<string, number>()
  for (const line of order.lines) {
    const id = String(line.productId)
    quantities.set(id, (quantities.get(id) ?? 0) + (line.quantity ?? 1))
  }
  return Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }))
}

export async function releaseUncommittedStock(order: OrderDoc, reason: string) {
  if (order.inventoryCommitted) return
  const id = String(order._id)
  const lines = stockLines(order)
  await undoStock(lines, id, order.inventoryReserved)
  if (order.inventoryReserved) await releaseStock(lines, id, reason)
  if (order.couponCode) {
    await Coupon.updateOne({ code: order.couponCode, countedOrders: order._id },
      { $inc: { usedCount: -1 }, $pull: { countedOrders: order._id } })
  }
  order.inventoryReserved = false
}

async function finalize(order: OrderDoc) {
  const id = String(order._id)
  const lines = stockLines(order)
  try {
    await commitStock(lines, id, order.inventoryReserved)
  } catch (err) {
    if (!(err instanceof ApiError) || err.code !== "INSUFFICIENT_STOCK") throw err
    await releaseUncommittedStock(order, "Insufficient stock")
    order.status = "cancelled"
    order.cancelReason = err.message
    order.cancelledAt = new Date()
    if (order.paymentMethod === "cod") order.paymentStatus = "failed"
    await order.save()
    return
  }
  if (order.couponCode) {
    await Coupon.updateOne({ code: order.couponCode, countedOrders: { $ne: order._id } },
      { $inc: { usedCount: 1 }, $addToSet: { countedOrders: order._id } })
  }
  if (order.userId) {
    await Cart.updateOne({ userId: order.userId, updatedAt: { $lte: order.createdAt } }, { $set: { lines: [], couponCode: "" } })
  }
  order.inventoryReserved = false
  order.inventoryCommitted = true
  order.status = "confirmed"
  ensureTimeline(order, "approved")
  await order.save()
  after(() => notifyOrder(order, "confirmed"))
  // The order is now durable. Per-product retry markers are no longer needed.
  await Product.updateMany({ _id: { $in: lines.map(line => line.productId) }, soldOrders: order._id }, { $pull: { soldOrders: order._id } })
  if (order.couponCode) await Coupon.updateOne({ code: order.couponCode }, { $pull: { countedOrders: order._id } })
}

export async function markPaid(order: OrderDoc, paymentId: string) {
  return withOrderUpdate(order._id, async current => {
    if (current.razorpayPaymentId && current.razorpayPaymentId !== paymentId) throw new ApiError(409, "Payment reference requires review")
    if (current.paymentStatus === "refunded") return current
    if (current.paymentStatus !== "paid") {
      current.paymentStatus = "paid"
      current.razorpayPaymentId = paymentId
      current.paidAt = new Date()
      await current.save()
    }
    if (current.status === "pending_payment" && !current.inventoryCommitted) await finalize(current)
    return current
  })
}

export async function cancelOpenCheckout(order: OrderDoc, reason: string) {
  return withOrderUpdate(order._id, async current => {
    if (current.status !== "pending_payment" || current.paymentStatus === "paid") return current
    await releaseUncommittedStock(current, reason)
    current.status = "cancelled"
    current.paymentStatus = "failed"
    current.cancelReason = reason
    current.cancelledAt = new Date()
    await current.save()
    return current
  })
}

export async function confirmCod(order: OrderDoc) {
  return withOrderUpdate(order._id, async current => {
    if (current.status === "pending_payment" && !current.inventoryCommitted) await finalize(current)
    if (current.status === "cancelled") throw new ApiError(409, current.cancelReason || "Order cancelled")
    return current
  })
}

export async function expireReservations() {
  await connectDb()
  const expired = await Order.find({
    status: "pending_payment",
    paymentStatus: { $ne: "paid" },
    inventoryCommitted: false,
    reservationExpiresAt: { $lt: new Date() },
  }).limit(20)
  for (const order of expired) await cancelOpenCheckout(order, "Checkout expired")
  return expired.length
}
