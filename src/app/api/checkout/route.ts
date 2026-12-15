import { ApiError, json, parseJson, withHandler } from "@/lib/api"
import { requireUser } from "@/lib/auth/session"
import { loadCart, serializeCart } from "@/lib/commerce/cart"
import { bonusUnits, cartSignature } from "@/lib/offers"
import { assertCanSell } from "@/lib/commerce/inventory"
import { quoteTotals } from "@/lib/commerce/pricing"
import { cancelOpenCheckout, expireReservations, confirmCod } from "@/lib/commerce/orders"
import { createRazorpayOrder, razorpayEnabled } from "@/lib/commerce/razorpay"
import { ensureTimeline } from "@/lib/commerce/tracking"
import { orderNumber } from "@/lib/crypto"
import { connectDb } from "@/lib/db"
import { env } from "@/lib/env"
import { notifyOrder } from "@/lib/mail"
import { checkoutSchema } from "@/lib/validators"
import { Order } from "@/models/Order"
import { Product } from "@/models/Product"
import { User } from "@/models/User"

export const POST = withHandler(async (request) => {
  const user = await requireUser()
  await expireReservations()
  await connectDb()
  const body = await parseJson(request, checkoutSchema)
  const cart = await loadCart()
  const serialized = await serializeCart(cart)
  if (!serialized.lines.length) throw new ApiError(400, "Your bag is empty")

  const items = await Promise.all(serialized.lines.map(async (line) => {
    const product = await Product.findById(line!.productId)
    if (!product?.active) throw new ApiError(409, "A product in your bag is no longer available")
    const free = bonusUnits(product.offer, line!.quantity)
    assertCanSell(product.stock, product.reserved, line!.quantity + free)
    const paid = {
      productId: product._id,
      slug: product.slug,
      name: product.name,
      image: product.images[0]?.src ?? "",
      sku: product.sku,
      price: product.price,
      quantity: line!.quantity,
    }
    return { product, quantity: paid.quantity, paid, free }
  }))
  const dbLines = items.flatMap(({ paid, free }) => free
    ? [paid, { ...paid, name: paid.name + " (Free)", quantity: free, price: 0 }]
    : [paid])

  const totals = await quoteTotals(dbLines.reduce((sum, line) => sum + line.price * line.quantity, 0), body.couponCode || cart.couponCode, String(user._id))
  if ((body.expectedCart != null && body.expectedCart !== cartSignature(items)) ||
      (body.expectedTotal != null && body.expectedTotal !== totals.total)) {
    throw new ApiError(409, "Your bag, offer or total changed. Refresh checkout to review it.")
  }
  if (!totals.settings.paymentsEnabled) throw new ApiError(503, "Checkout is temporarily paused")
  const minOrder = totals.settings.minOrderAmount ?? 0
  if (minOrder > 0 && totals.total < minOrder) {
    throw new ApiError(400, `Minimum order is ₹${minOrder}`)
  }
  if (body.paymentMethod === "cod" && totals.settings.codEnabled === false) {
    throw new ApiError(400, "Cash on delivery is not available")
  }
  if (body.paymentMethod !== "cod" && totals.settings.onlinePaymentsEnabled === false) {
    throw new ApiError(400, "Online payment is not available")
  }

  if (body.paymentMethod !== "cod" && !razorpayEnabled()) {
    throw new ApiError(503, "Online payments are temporarily unavailable.")
  }

  const order = await Order.create({
    orderNumber: orderNumber(),
    userId: user._id,
    email: body.email.toLowerCase(),
    phone: body.phone,
    name: body.name,
    shipping: body.shipping,
    lines: dbLines,
    subtotal: totals.subtotal,
    discount: totals.discount,
    shippingFee: totals.shippingFee,
    tax: totals.tax,
    total: totals.total,
    couponCode: totals.couponCode,
    status: "pending_payment",
    paymentStatus: "pending",
    paymentMethod: body.paymentMethod === "cod" ? "cod" : "razorpay",
    inventoryReserved: false,
    reservationExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
    timeline: [],
  })
  ensureTimeline(order, "placed")
  await order.save()

  if (body.saveAddress) {
    const addresses = user.addresses ?? []
    const next = {
      label: "Home",
      name: body.shipping.name,
      phone: body.shipping.phone,
      line1: body.shipping.line1,
      line2: body.shipping.line2 ?? "",
      city: body.shipping.city,
      state: body.shipping.state,
      pincode: body.shipping.pincode,
      country: body.shipping.country ?? "India",
      isDefault: addresses.length === 0,
    }
    await User.findByIdAndUpdate(user._id, { $push: { addresses: next }, phone: user.phone || body.phone, name: user.name || body.name })
  }

  if (body.paymentMethod === "cod") {
    await confirmCod(order)
    return json({
      paymentMethod: "cod" as const,
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      amount: totals.total,
    })
  }

  try {
    const rzpOrder = await createRazorpayOrder({
      amountInr: totals.total,
      receipt: order.orderNumber,
      notes: { orderId: String(order._id) },
    })
    order.razorpayOrderId = rzpOrder.id
    order.paymentMethod = "razorpay"
    await order.save()
    void notifyOrder(order, "awaiting_payment")

    return json({
      paymentMethod: "razorpay" as const,
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      amount: totals.total,
      razorpayOrderId: rzpOrder.id,
      razorpayKey: env.razorpayKeyId,
      name: order.name,
      email: order.email,
      phone: order.phone,
    })
  } catch (err) {
    await cancelOpenCheckout(order, "Razorpay order creation failed")
    throw err
  }
})

export const GET = withHandler(async () => {
  const user = await requireUser()
  const cart = await loadCart()
  const serialized = await serializeCart(cart)
  const totals = await quoteTotals(serialized.subtotal, cart.couponCode, String(user._id))
  return json({
    cart: serialized,
    totals,
    razorpayEnabled: razorpayEnabled() && totals.settings.onlinePaymentsEnabled !== false,
    codEnabled: totals.settings.codEnabled !== false,
    paymentsEnabled: totals.settings.paymentsEnabled !== false,
    minOrderAmount: totals.settings.minOrderAmount ?? 0,
    estimatedDelivery: totals.settings.estimatedDelivery ?? "",
    profile: {
      name: user.name,
      email: user.email,
      phone: user.phone,
      addresses: user.addresses,
    },
  })
})
