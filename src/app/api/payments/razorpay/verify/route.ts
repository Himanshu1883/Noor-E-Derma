import { z } from "zod"
import { ApiError, json, withHandler } from "@/lib/api"
import { requireUser } from "@/lib/auth/session"
import { markPaid } from "@/lib/commerce/orders"
import { fetchPayment, matchesOrder, verifyCheckoutSignature } from "@/lib/commerce/razorpay"
import { connectDb } from "@/lib/db"
import { Order } from "@/models/Order"

const schema = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
})

export const POST = withHandler(async (request) => {
  const user = await requireUser()
  const body = schema.parse(await request.json())
  await connectDb()
  const order = await Order.findOne({ userId: user._id, razorpayOrderId: body.razorpay_order_id })
  if (!order?.razorpayOrderId) throw new ApiError(404, "Order not found")
  if (!verifyCheckoutSignature(order.razorpayOrderId, body.razorpay_payment_id, body.razorpay_signature)) {
    throw new ApiError(400, "Payment signature mismatch")
  }
  const payment = await fetchPayment(body.razorpay_payment_id)
  if (payment.id !== body.razorpay_payment_id || !matchesOrder(payment, order.razorpayOrderId, order.total)) {
    throw new ApiError(409, "Payment details require review")
  }
  if (payment.status !== "captured") {
    throw new ApiError(409, "Payment is awaiting confirmation. Check your orders before trying again.")
  }
  const updated = await markPaid(order, payment.id)
  if (updated.paymentStatus === "refunded") throw new ApiError(409, "This payment has been refunded.")
  if (updated.status === "cancelled") {
    throw new ApiError(409, "Payment received, but this order could not be fulfilled. Contact support with your order number.")
  }
  return json({ ok: true, orderNumber: order.orderNumber, orderId: String(order._id) })
})
