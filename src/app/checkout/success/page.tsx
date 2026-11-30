"use client"

import { Check, Copy, PackageSearch } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { toast } from "sonner"
import { PageBusy } from "@/components/Busy"
import { GoldButton } from "@/components/GoldButton"
import { DownloadInvoiceButton } from "@/components/order/DownloadInvoiceButton"
import { api } from "@/lib/client"

type SuccessOrder = {
  orderNumber: string
  status: string
  paymentStatus: string
  paymentMethod?: string
}

function SuccessInner() {
  const params = useSearchParams()
  const requested = (params.get("order") ?? "").trim().toUpperCase()
  const [copied, setCopied] = useState(false)
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading")
  const [order, setOrder] = useState<SuccessOrder | null>(null)

  useEffect(() => {
    if (!requested) {
      setState("missing")
      return
    }
    let cancelled = false
    api<{ order: SuccessOrder }>(`/api/orders/${encodeURIComponent(requested)}`)
      .then((data) => {
        if (cancelled) return
        const found = data.order
        const closed = found.status === "pending_payment" || found.status === "cancelled"
        if (!found.orderNumber || closed) {
          setState("missing")
          return
        }
        setOrder(found)
        setState("ok")
      })
      .catch(() => {
        if (!cancelled) setState("missing")
      })
    return () => {
      cancelled = true
    }
  }, [requested])

  const copy = async () => {
    if (!order?.orderNumber) return
    try {
      await navigator.clipboard.writeText(order.orderNumber)
      setCopied(true)
      toast.success("Order ID copied")
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error("Could not copy the order ID")
    }
  }

  if (state === "loading") {
    return (
      <main className="dewy pt-28 pb-24">
        <PageBusy label="Confirming your order" />
      </main>
    )
  }

  if (state === "missing" || !order) {
    return (
      <main className="dewy min-w-0 max-w-full overflow-x-clip pt-28 pb-24">
        <div className="mx-auto max-w-lg px-5 text-center">
          <p className="eyebrow">Orders</p>
          <h1 className="mt-3 text-4xl md:text-5xl">We could not confirm this order</h1>
          <p className="mt-4 text-ink/70">
            That link is not tied to a completed order on this account. Track with your order ID, or open your orders.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <GoldButton to="/track-order">
              <PackageSearch size={16} /> Track order
            </GoldButton>
            <Link href="/account/orders" className="inline-flex h-12 items-center rounded-full px-6 text-[13px] ring-1 ring-sage-200">
              View my orders
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const cod = order.paymentMethod === "cod"

  return (
    <main className="dewy min-w-0 max-w-full overflow-x-clip pt-28 pb-24">
      <div className="mx-auto max-w-lg px-5 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#3cba54] text-white shadow-[0_16px_40px_-12px_rgba(60,186,84,0.8)]">
          <Check size={36} strokeWidth={3} />
        </div>
        <p className="eyebrow mt-8">Hurray</p>
        <h1 className="mt-3 text-5xl leading-none">Order placed</h1>
        <p className="mt-4 text-ink/70">
          {cod
            ? "Your Cash on Delivery order is confirmed. Keep the amount ready when it arrives."
            : "Payment received. Your ritual is being packed with care."}
        </p>
        <div className="mt-6 rounded-[24px] bg-ivory px-5 py-4 ring-1 ring-sage-100">
          <p className="text-[11px] tracking-[0.16em] text-ink/45 uppercase">Track order ID</p>
          <div className="mt-1 flex items-center justify-center gap-2">
            <p className="font-mono text-lg font-semibold tracking-wide">{order.orderNumber}</p>
            <button type="button" onClick={() => void copy()} className="grid h-8 w-8 place-items-center rounded-full bg-white ring-1 ring-sage-100" aria-label="Copy order ID">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <DownloadInvoiceButton
            orderNumber={order.orderNumber}
            status={order.status}
            paymentStatus={order.paymentStatus}
            variant="solid"
            from={`/checkout/success?order=${encodeURIComponent(order.orderNumber)}`}
          />
          <GoldButton to={`/track-order?order=${encodeURIComponent(order.orderNumber)}`} variant="outline">
            <PackageSearch size={16} /> Track order
          </GoldButton>
          <Link href="/account/orders" className="inline-flex h-12 items-center rounded-full px-6 text-[13px] ring-1 ring-sage-200">
            View my orders
          </Link>
        </div>
      </div>
    </main>
  )
}

export default function Page() {
  return (
    <Suspense>
      <SuccessInner />
    </Suspense>
  )
}
