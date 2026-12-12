import { commerceTransaction, connectDb } from "@/lib/db"
import { ApiError } from "@/lib/api"
import { after } from "next/server"
import { loadCart } from "@/lib/commerce/cart"
import { commitStock, releaseStock } from "@/lib/commerce/inventory"
import { notifyOrder } from "@/lib/mail"
import { Coupon } from "@/models/Coupon"
import { Order } from "@/models/Order"
import { Cart } from "@/models/Cart"
import { ensureTimeline } from "@/lib/commerce/tracking"

async function clearOrderCart(order: InstanceType<typeof Order>) {
  if (order.userId) {
    await Cart.updateOne({ userId: order.userId }, { $set: { lines: [], couponCode: "" } })
  }
  const cart = await loadCart()
  cart.set("lines", [])
  cart.couponCode = ""
  await cart.save()
}

async function commitIfNeeded(order: InstanceType<typeof Order>, notePaid: boolean) {
  if (order.inventoryCommitted) return
  await commitStock(
    order.lines.map((l) => ({ productId: String(l.productId), quantity: l.quantity ?? 1 })),
    String(order._id),
  )
  order.inventoryCommitted = true
  order.inventoryReserved = false
  void notePaid
}

export async function markPaid(order: InstanceType<typeof Order>, paymentId: string) {
  const result = await commerceTransaction(async () => {
    const current = await Order.findById(order._id).orFail()
    if (current.razorpayPaymentId && current.razorpayPaymentId !== paymentId) {
      throw new ApiError(409, "Payment reference requires review")
    }
    if (["paid", "refunded"].includes(current.paymentStatus)) return { current, confirmed: false }
    current.paymentStatus = "paid"
    current.razorpayPaymentId = paymentId
    current.paidAt = new Date()
    const confirmed = current.status === "pending_payment" && current.inventoryReserved
    if (confirmed) {
      await commitIfNeeded(current, true)
      current.status = "confirmed"
      ensureTimeline(current, "placed")
      ensureTimeline(current, "approved")
      if (current.couponCode) await Coupon.updateOne({ code: current.couponCode }, { $inc: { usedCount: 1 } })
      await Cart.updateOne({ userId: current.userId, updatedAt: { $lte: current.createdAt } }, { $set: { lines: [], couponCode: "" } })
    }
    await current.save()
    return { current, confirmed }
  })
  if (result.confirmed) after(() => notifyOrder(result.current, "confirmed"))
  return result.current
}

export async function cancelOpenCheckout(order: InstanceType<typeof Order>, reason: string) {
  return commerceTransaction(async () => {
    const current = await Order.findById(order._id)
    if (!current || current.status !== "pending_payment" || current.paymentStatus === "paid") return current
    if (current.inventoryReserved && !current.inventoryCommitted) {
      await releaseStock(
        current.lines.map((l) => ({ productId: String(l.productId), quantity: l.quantity ?? 1 })),
        String(current._id),
        reason,
      )
      current.inventoryReserved = false
    }
    current.status = "cancelled"
    current.paymentStatus = "failed"
    current.cancelReason = reason
    current.cancelledAt = new Date()
    await current.save()
    return current
  })
}

export async function confirmCod(order: InstanceType<typeof Order>) {
  await commitIfNeeded(order, false)
  order.paymentMethod = "cod"
  order.paymentStatus = "pending"
  order.status = "confirmed"
  ensureTimeline(order, "placed")
  ensureTimeline(order, "approved", "Your Order Has Been Approved")
  if (order.couponCode) await Coupon.updateOne({ code: order.couponCode }, { $inc: { usedCount: 1 } })
  await order.save()
  await clearOrderCart(order)
  void notifyOrder(order, "confirmed")
  return order
}

export async function expireReservations() {
  await connectDb()
  const expired = await Order.find({
    status: "pending_payment",
    inventoryReserved: true,
    inventoryCommitted: false,
    reservationExpiresAt: { $lt: new Date() },
  })
  for (const order of expired) {
    await cancelOpenCheckout(order, "Reservation expired")
  }
  return expired.length
}
