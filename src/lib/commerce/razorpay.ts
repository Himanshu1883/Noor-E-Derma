import crypto from "node:crypto"
import Razorpay from "razorpay"
import { ApiError } from "@/lib/api"
import { safeEqual } from "@/lib/crypto"
import { env } from "@/lib/env"
import { logger } from "@/lib/logger"

const PLACEHOLDER = /476828979824/

export function razorpayEnabled() {
  const id = env.razorpayKeyId
  const secret = env.razorpayKeySecret
  const production = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : env.isProd
  const localLive = !process.env.VERCEL_ENV && env.nodeEnv === "development" &&
    process.env.RAZORPAY_LOCAL_LIVE === "true" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(env.appUrl)
  const prefix = production || (localLive && id.startsWith("rzp_live_")) ? "rzp_live_" : "rzp_test_"
  return Boolean(id.startsWith(prefix) && /^rzp_(test|live)_[A-Za-z0-9]{8,}$/.test(id)
    && secret && !PLACEHOLDER.test(id) && !PLACEHOLDER.test(secret)
    && env.razorpayWebhookSecret && env.razorpayWebhookSecret !== secret)
}

export function razorpayClient() {
  if (!razorpayEnabled()) throw new ApiError(503, "Online payments are temporarily unavailable.")
  return new Razorpay({ key_id: env.razorpayKeyId, key_secret: env.razorpayKeySecret })
}

export async function fetchPayment(id: string) {
  const client = razorpayClient()
  try {
    return await client.payments.fetch(id)
  } catch {
    throw new ApiError(503, "Payment confirmation is delayed. Check your orders before trying again.")
  }
}

export function matchesOrder(payment: { order_id: string; amount: number | string; currency: string }, orderId: string, total: number) {
  return payment.order_id === orderId && payment.currency === "INR" && Number(payment.amount) === Math.round(total * 100)
}

export async function createRazorpayOrder(input: {
  amountInr: number
  receipt: string
  notes: Record<string, string>
}) {
  const paise = Math.round(input.amountInr * 100)
  if (!Number.isFinite(paise) || paise < 100) {
    throw new ApiError(400, "Order total is too small to pay online.")
  }
  try {
    return await razorpayClient().orders.create({
      amount: paise,
      currency: "INR",
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    })
  } catch {
    logger.error("razorpay_order_create_failed")
    throw new ApiError(502, "Online payment could not be started. Please try again later.")
  }
}

export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  if (!orderId || !paymentId || !signature || !env.razorpayKeySecret) return false
  const body = `${orderId}|${paymentId}`
  const expected = crypto.createHmac("sha256", env.razorpayKeySecret).update(body).digest("hex")
  return safeEqual(expected, signature)
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string) {
  const secret = env.razorpayWebhookSecret
  if (!secret || !signature) return false
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex")
  return safeEqual(expected, signature)
}
