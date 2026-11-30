import { z } from "zod"
import { ApiError, json, withHandler } from "@/lib/api"
import { requireUser } from "@/lib/auth/session"
import { oid } from "@/lib/commerce/inventory"
import { cancelOpenCheckout } from "@/lib/commerce/orders"
import { connectDb } from "@/lib/db"
import { Order } from "@/models/Order"

const schema = z.object({ orderId: z.string().min(1) })

export const POST = withHandler(async (request) => {
  const user = await requireUser()
  const body = schema.parse(await request.json())
  await connectDb()
  const order = await Order.findOne({ _id: oid(body.orderId), userId: user._id })
  if (!order) throw new ApiError(404, "Order not found")
  if (order.status !== "pending_payment") return json({ ok: true, alreadyClosed: true })
  await cancelOpenCheckout(order, "Payment window closed")
  return json({ ok: true })
})
