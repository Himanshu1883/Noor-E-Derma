"use client"

import { ChevronDown, Lock, ShoppingBag, Tag, Truck } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { CheckoutSkeleton } from "@/components/Skeleton"
import { BagItems } from "@/components/BagItems"
import { PaymentPanel } from "@/components/pay/PaymentPanel"
import { useAuth } from "@/context/AuthContext"
import { useCart, type CartLine } from "@/context/CartContext"
import type { PublicAddress } from "@/lib/auth/types"
import { bonusUnits, cartSignature } from "@/lib/offers"
import { api, bustApi } from "@/lib/client"
import { formatINR } from "@/lib/format"

type Quote = {
  cart: { subtotal: number; lines: CartLine[] }
  totals: {
    subtotal: number
    discount: number
    shippingFee: number
    tax: number
    total: number
    couponCode: string
  }
  profile: { name: string; email: string; phone: string; addresses: PublicAddress[] }
  razorpayEnabled?: boolean
  codEnabled?: boolean
  paymentsEnabled?: boolean
  minOrderAmount?: number
  estimatedDelivery?: string
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void }
  }
}

const field = "mt-1.5 block min-h-11 w-full rounded-xl border border-sage-200 bg-white px-3 py-2 text-base font-normal text-ink outline-none placeholder:text-ink/50 focus:border-gold-deep focus:ring-2 focus:ring-gold/15 sm:text-sm"
const label = "min-w-0 text-[13px] font-medium text-ink/85"

type Ship = {
  name: string
  email: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  pincode: string
}

const emptyShip: Ship = {
  name: "",
  email: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
}

export default function CheckoutPage() {
  const { user, loading: authLoading } = useAuth()
  const { lines: bag, ready, refresh } = useCart()
  const router = useRouter()
  const [quote, setQuote] = useState<Quote | null>(null)
  const [pending, setPending] = useState(false)
  const [couponBusy, setCouponBusy] = useState(false)
  const [coupon, setCoupon] = useState("")
  const [method, setMethod] = useState<"razorpay" | "cod">("razorpay")
  const [ship, setShip] = useState<Ship>(emptyShip)
  const [prefilled, setPrefilled] = useState(false)
  const lines = quote?.cart.lines ?? bag
  const [updating, setUpdating] = useState(false)
  const writing = useRef(false)

  useEffect(() => {
    if (!ready || authLoading) return
    let cancelled = false
    bustApi("/api/checkout")
    api<Quote>("/api/checkout")
      .then((data) => {
        if (cancelled) return
        setQuote(data)
        setCoupon((code) => code || data.totals.couponCode || "")
        if (data.razorpayEnabled === false && data.codEnabled !== false) setMethod("cod")
        else if (data.codEnabled === false && data.razorpayEnabled) setMethod("razorpay")
        const saved = data.profile.addresses.find((a) => a.isDefault) ?? data.profile.addresses[0]
        setShip({
          name: data.profile.name || saved?.name || user?.name || "",
          email: data.profile.email || user?.email || "",
          phone: data.profile.phone || saved?.phone || user?.phone || "",
          line1: saved?.line1 || "",
          line2: saved?.line2 || "",
          city: saved?.city || "",
          state: saved?.state || "",
          pincode: saved?.pincode || "",
        })
      })
      .catch((e) => {
        if (cancelled) return
        setQuote(null)
        toast.error(e instanceof Error ? e.message : "Could not load checkout")
      })
      .finally(() => { if (!cancelled) setPrefilled(true) })
    return () => { cancelled = true }
  }, [ready, authLoading, user?.id, user?.name, user?.email, user?.phone])

  useEffect(() => {
    const s = document.createElement("script")
    s.src = "https://checkout.razorpay.com/v1/checkout.js"
    s.async = true
    document.body.appendChild(s)
    return () => s.remove()
  }, [])

  const empty = lines.length === 0
  const patchShip = (key: keyof Ship) => (e: { target: { value: string } }) =>
    setShip((current) => ({ ...current, [key]: e.target.value }))
  const total = quote?.totals.total ?? 0

  const persistQty = async (id: string, quantity: number) => {
    if (writing.current || pending || couponBusy) return
    writing.current = true
    setUpdating(true)
    try {
      await api("/api/cart", { method: "POST", body: JSON.stringify({ productId: id, quantity }) })
      const updated = await api<Quote>("/api/checkout").catch(err => {
        setQuote(null)
        throw err
      })
      setQuote(updated)
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update quantity")
    } finally {
      writing.current = false
      setUpdating(false)
    }
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!quote || pending || writing.current || couponBusy) return
    if (empty) return toast.error("Your bag is empty")
    if (quote?.paymentsEnabled === false) return toast.error("Checkout is temporarily paused")
    if ((quote?.minOrderAmount ?? 0) > 0 && total < (quote?.minOrderAmount ?? 0)) {
      return toast.error(`Minimum order is ${formatINR(quote!.minOrderAmount!)}`)
    }
    if (method === "razorpay" && !quote?.razorpayEnabled) {
      return toast.error("Online payment is not available yet. Please choose Cash on Delivery.")
    }
    if (method === "cod" && quote?.codEnabled === false) {
      return toast.error("Cash on delivery is not available")
    }
    const form = new FormData(e.currentTarget)
    setPending(true)
    try {
      const started = await api<{
        paymentMethod: "cod" | "razorpay"
        orderId: string
        orderNumber: string
        amount: number
        razorpayOrderId?: string
        razorpayKey?: string
        name?: string
        email?: string
        phone?: string
      }>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({
          paymentMethod: method,
          expectedTotal: total,
          expectedCart: cartSignature(lines),
          name: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone"),
          saveAddress: true,
          couponCode: quote?.totals.couponCode || "",
          shipping: {
            name: form.get("name"),
            phone: form.get("phone"),
            line1: form.get("line1"),
            line2: form.get("line2"),
            city: form.get("city"),
            state: form.get("state"),
            pincode: form.get("pincode"),
            country: "India",
          },
        }),
      })

      if (started.paymentMethod === "cod") {
        toast.success("Order placed")
        await refresh()
        router.push(`/checkout/success?order=${started.orderNumber}&pay=cod`)
        return
      }

      if (!window.Razorpay) throw new Error("Razorpay checkout failed to load")
      const rzp = new window.Razorpay({
        key: started.razorpayKey,
        amount: Math.round(started.amount * 100),
        currency: "INR",
        name: "NOOR E DERMA",
        description: `Order ${started.orderNumber}`,
        image: "/favicon.png",
        order_id: started.razorpayOrderId,
        prefill: { name: started.name, email: started.email, contact: started.phone },
        notes: { orderNumber: started.orderNumber },
        theme: { color: "#072654" },
        method: { netbanking: true, card: true, upi: true, wallet: true },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const done = await api<{ orderNumber: string }>("/api/payments/razorpay/verify", {
              method: "POST",
              body: JSON.stringify(response),
            })
            toast.success("Payment successful")
            await refresh()
            router.push(`/checkout/success?order=${done.orderNumber}&pay=razorpay`)
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not verify payment")
            router.push("/account/orders")
          }
        },
        modal: {
          ondismiss: () => {
            void api("/api/checkout/abandon", {
              method: "POST",
              body: JSON.stringify({ orderId: started.orderId }),
            }).catch(() => undefined)
            toast("Payment window closed. Your bag is unchanged — you can try again.")
          },
        },
      })
      rzp.open()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Checkout failed")
    } finally {
      setPending(false)
    }
  }

  const applyCoupon = async (code: string) => {
    if (writing.current || couponBusy || pending) return
    setCouponBusy(true)
    try {
      const data = await api<{ totals: Quote["totals"]; message: string }>("/api/coupons/apply", {
        method: "POST",
        body: JSON.stringify({ code }),
      })
      setCoupon("")
      toast.success(data.message)
      setQuote((q) => (q ? { ...q, totals: data.totals } : q))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid code")
    } finally {
      setCouponBusy(false)
    }
  }

  if (!ready || authLoading || !prefilled) return <CheckoutSkeleton />

  if (!quote || empty) {
    return (
      <main className="grid min-h-[70svh] place-items-center bg-[#fcfaf6] px-5 py-16 text-center md:pt-36">
        <div>
          <ShoppingBag size={35} strokeWidth={1.4} className="mx-auto mb-5 text-gold-deep" />
          <h1 className="text-4xl">{quote ? "Your bag is empty" : "We couldn’t load checkout"}</h1>
          {quote ? (
            <div className="mt-7 flex flex-wrap items-center justify-center gap-5 text-sm font-medium">
              <Link href="/shop" className="rounded-xl bg-sage-800 px-6 py-4 text-white">Continue shopping</Link>
              <Link href="/account/orders" className="underline underline-offset-4">View my orders</Link>
            </div>
          ) : (
            <button type="button" onClick={() => window.location.reload()} className="mt-7 rounded-xl bg-sage-800 px-6 py-4 text-white">Try again</button>
          )}
        </div>
      </main>
    )
  }

  const { subtotal, discount, shippingFee, tax, couponCode } = quote.totals
  const count = lines.reduce((sum, line) => sum + line.quantity + bonusUnits(line.product.offer, line.quantity), 0)
  const busy = updating || pending || couponBusy
  const minimum = quote.minOrderAmount ?? 0
  const card = "min-w-0 rounded-2xl border border-sage-100 bg-white px-4 py-5 sm:px-6 sm:py-6"

  return (
    <main className="min-h-svh bg-[#fcfaf6] pb-14 text-ink">
      <div className="mx-auto max-w-6xl px-4 pt-5 md:px-8 md:pt-32">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-2 md:mb-7">
          <h1 className="text-4xl md:text-5xl">Checkout</h1>
          <span className="inline-flex items-center gap-1.5 text-xs text-ink/70">
            <Lock size={14} /> Secure checkout
          </span>
        </header>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-7">
          <aside className="min-w-0 lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1">
            <details open id="order-summary" className="group scroll-mt-28 rounded-2xl border border-sage-100 bg-white px-4 sm:px-6">
              <summary className="flex min-h-16 cursor-pointer list-none flex-wrap items-center gap-2 py-3 [&::-webkit-details-marker]:hidden">
                <span className="font-display text-2xl">Order summary</span>
                <span className="text-xs text-ink/65">{count} {count === 1 ? "item" : "items"}</span>
                <span className="ml-auto text-sm font-semibold group-open:hidden">{formatINR(total)}</span>
                <ChevronDown size={17} className="group-open:ml-auto group-open:rotate-180" />
              </summary>
              <div className="border-t border-sage-100 pb-5">
                <BagItems lines={lines} busy={busy} onChange={(line, quantity) => persistQty(line.product.slug || line.productId, quantity)} />
                {couponCode ? (
                  <div className="flex items-center gap-2 rounded-xl bg-sage-50 px-3 text-sm text-sage-800">
                    <Tag size={16} /> {couponCode} applied
                    <button type="button" disabled={busy} className="ml-auto min-h-11 underline" onClick={() => applyCoupon("")}>Remove</button>
                  </div>
                ) : (
                  <form className="flex gap-2" onSubmit={event => { event.preventDefault(); if (coupon.trim()) void applyCoupon(coupon) }}>
                    <input aria-label="Coupon code" className={field + " !mt-0 min-w-0 flex-1"} placeholder="Coupon code" autoComplete="off"
                      value={coupon} disabled={busy} onChange={e => setCoupon(e.target.value)} />
                    <button type="submit" disabled={busy || !coupon.trim()} className="rounded-xl bg-sage-50 px-5 text-sm font-medium text-sage-800 disabled:text-ink/55">
                      {couponBusy ? "Applying…" : "Apply"}
                    </button>
                  </form>
                )}
                <dl className="mt-5 space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatINR(subtotal)}</dd></div>
                  {discount > 0 && <div className="flex justify-between text-sage-600"><dt>Discount</dt><dd>−{formatINR(discount)}</dd></div>}
                  <div className="flex justify-between"><dt>Shipping</dt><dd>{shippingFee ? formatINR(shippingFee) : "Free"}</dd></div>
                  {tax > 0 && <div className="flex justify-between"><dt>Tax</dt><dd>{formatINR(tax)}</dd></div>}
                  <div aria-live="polite" className="mt-4 flex justify-between border-t border-sage-100 pt-4 text-lg font-semibold">
                    <dt>Total</dt><dd>{updating ? "Updating…" : formatINR(total)}</dd>
                  </div>
                </dl>
                {quote.estimatedDelivery && <p className="mt-3 flex items-center gap-2 text-xs text-ink/70"><Truck size={16} /> {quote.estimatedDelivery}</p>}
              </div>
            </details>
          </aside>
          <form onSubmit={onSubmit} className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
            <div className={card}>
              <section>
                <h2 className="text-2xl">Contact details</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className={label}>Full name
                    <input name="name" value={ship.name} onChange={patchShip("name")} autoComplete="name" minLength={2} maxLength={80} required className={field} />
                  </label>
                  <label className={label}>Phone number
                    <input name="phone" type="tel" value={ship.phone} onChange={patchShip("phone")} autoComplete="tel" minLength={8} maxLength={20} required className={field} />
                  </label>
                  <label className={label + " sm:col-span-2"}>Email address
                    <input name="email" type="email" value={ship.email} onChange={patchShip("email")} autoComplete="email" required className={field} />
                  </label>
                </div>
              </section>
              <section className="mt-6 border-t border-sage-100 pt-5">
                <h2 className="text-2xl">Delivery address</h2>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <label className={label + " col-span-2"}>House number, building and street
                    <input name="line1" value={ship.line1} onChange={patchShip("line1")} autoComplete="address-line1" minLength={4} maxLength={120} required className={field} />
                  </label>
                  <label className={label + " col-span-2"}>Area or landmark <span className="font-normal text-ink/60">(optional)</span>
                    <input name="line2" value={ship.line2} onChange={patchShip("line2")} autoComplete="address-line2" maxLength={120} className={field} />
                  </label>
                  <label className={label}>City
                    <input name="city" value={ship.city} onChange={patchShip("city")} autoComplete="address-level2" minLength={2} maxLength={60} required className={field} />
                  </label>
                  <label className={label}>PIN code
                    <input name="pincode" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} title="Enter a 6-digit PIN code" value={ship.pincode} onChange={patchShip("pincode")} autoComplete="postal-code" required className={field} />
                  </label>
                  <label className={label + " col-span-2"}>State
                    <input name="state" value={ship.state} onChange={patchShip("state")} autoComplete="address-level1" minLength={2} maxLength={60} required className={field} />
                  </label>
                </div>
              </section>
            </div>
            {minimum > total && <p role="status" className="text-sm">Minimum order is {formatINR(minimum)}. <Link href="/shop" className="underline">Continue shopping</Link></p>}
            <PaymentPanel method={method} onMethod={setMethod} total={total} pending={pending}
              disabled={busy || minimum > total}
              onlineEnabled={!!quote.razorpayEnabled && quote.paymentsEnabled !== false}
              codEnabled={quote.codEnabled !== false && quote.paymentsEnabled !== false} />
            <p className="px-1 text-xs leading-relaxed text-ink/70">
              By placing your order, you agree to our <Link href="/policies/terms" className="underline">terms</Link>,{" "}
              <Link href="/policies/shipping" className="underline">shipping policy</Link> and{" "}
              <Link href="/policies/refund" className="underline">refund policy</Link>.
            </p>
          </form>
        </div>
      </div>
    </main>
  )
}
