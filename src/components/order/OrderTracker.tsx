"use client"

import { Check } from "lucide-react"
import { StatusChip } from "@/components/account/ui"
import { DownloadInvoiceButton } from "@/components/order/DownloadInvoiceButton"
import { cn } from "@/lib/cn"
import { formatINR } from "@/lib/format"

export type TrackPayload = {
  orderNumber: string
  status: string
  paymentStatus: string
  paymentMethod?: string
  trackingNumber?: string
  carrier?: string
  trackingUrl?: string
  total: number
  subtotal?: number
  discount?: number
  shippingFee?: number
  tax?: number
  couponCode?: string
  createdAt?: string
  shipping?: {
    name?: string
    phone?: string
    line1?: string
    line2?: string
    city?: string
    state?: string
    pincode?: string
  }
  lines?: { name?: string; quantity?: number; price?: number; image?: string; sku?: string }[]
  cancelled?: boolean
  steps: { key: string; label: string; done: boolean; current: boolean; at?: string }[]
  events: { key: string; title: string; detail: string; at?: string }[]
}

function stamp(iso?: string) {
  if (!iso) return "—"
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))
}

export function OrderTracker({
  track,
  tab,
  onTab,
  phone,
}: {
  track: TrackPayload
  tab: "details" | "track"
  onTab: (tab: "details" | "track") => void
  phone?: string
}) {
  const current = track.events.find((e) => e.key === track.steps.find((s) => s.current)?.key) ?? track.events.at(-1)

  return (
    <div className="rounded-2xl border border-sage-100 bg-white [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-sage-100 px-4 py-3 md:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-base font-medium text-ink">#{track.orderNumber}</p>
          <StatusChip status={track.status} />
        </div>
        <DownloadInvoiceButton
          orderNumber={track.orderNumber}
          status={track.status}
          paymentStatus={track.paymentStatus}
          phone={phone}
          appearance="inline"
          className="!flex-wrap gap-y-0 text-gold-deep [&>*]:min-h-11"
        />
      </div>

      <div className="mx-4 mt-4 flex gap-1 rounded-xl bg-[#f8f5ef] p-1 md:mx-6">
        {(
          [
            ["track", "Track"],
            ["details", "Details"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => onTab(id)}
            className={cn(
              "min-h-11 flex-1 rounded-lg text-sm font-medium",
              tab === id ? "bg-white text-sage-800 shadow-sm ring-1 ring-sage-100" : "text-ink/70 hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "track" ? (
        <div className="px-5 py-6 md:px-6 md:py-8">
          {track.cancelled ? (
            <p className="text-center text-sm text-red-700">This order was cancelled or refunded.</p>
          ) : (
            <>
              <ol className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-start sm:gap-0">
                {track.steps.map((step, i) => (
                  <li key={step.key} className="relative flex flex-1 items-center gap-3 sm:flex-col sm:gap-0">
                    {i < track.steps.length - 1 ? (
                      <span
                        className={cn(
                          "absolute top-[13px] left-[13px] h-[calc(100%+0.75rem)] w-px sm:left-1/2 sm:h-px sm:w-full",
                          track.steps[i + 1]?.done ? "bg-gold-deep/70" : "bg-sage-100",
                        )}
                      />
                    ) : null}
                    <span
                      className={cn(
                        "relative z-[1] grid h-[26px] w-[26px] place-items-center rounded-full ring-4 ring-white",
                        step.done ? "bg-sage-800 text-white" : "border border-sage-200 bg-ivory text-ink/60",
                      )}
                    >
                      {step.done ? <Check size={13} strokeWidth={3} /> : <span className="text-xs">{i + 1}</span>}
                    </span>
                    <p className={cn("text-[13px] sm:mt-2 sm:text-center sm:text-xs", step.current ? "font-medium text-ink" : "text-ink/70")}>
                      {step.label}
                    </p>
                  </li>
                ))}
              </ol>

              {current ? (
                <p className="mt-6 rounded-xl bg-ivory p-3 text-center text-sm text-ink/80">{current.detail}</p>
              ) : null}

              <ul className="mt-8 space-y-0 border-t border-sage-50">
                {track.events.map((event) => (
                  <li key={event.key} className="grid gap-1 border-b border-sage-50 py-3.5 text-sm md:grid-cols-[7.5rem_1fr_auto] md:items-baseline md:gap-4">
                    <span className="font-medium text-ink">{event.title}</span>
                    <span className="text-ink/70">{event.detail}</span>
                    <span className="text-[12px] text-ink/70 md:text-right">{stamp(event.at)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : (
        <div className="grid gap-8 px-5 py-6 md:grid-cols-2 md:px-6 md:py-7">
          <div>
            <p className="text-[11px] tracking-[0.14em] text-ink/70 uppercase">Items</p>
            <ul className="mt-3 divide-y divide-sage-50">
              {(track.lines ?? []).map((line, i) => (
                <li key={i} className="flex items-center gap-3 py-3 first:pt-0">
                  <span className="h-12 w-12 overflow-hidden rounded-xl bg-peach">
                    {line.image ? <img src={line.image} alt="" className="h-full w-full object-contain" /> : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{line.name}</p>
                    <p className="text-[12px] text-ink/70">Qty {line.quantity}</p>
                  </div>
                  <p className="text-sm font-medium">{formatINR((line.price ?? 0) * (line.quantity ?? 1))}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-sage-50 pt-3 text-sm">
              {track.subtotal != null ? (
                <div className="flex justify-between text-ink/70">
                  <dt>Subtotal</dt>
                  <dd>{formatINR(track.subtotal)}</dd>
                </div>
              ) : null}
              {(track.discount ?? 0) > 0 ? (
                <div className="flex justify-between text-sage-600">
                  <dt>{track.couponCode ? `Coupon ${track.couponCode}` : "Discount"}</dt>
                  <dd>−{formatINR(track.discount ?? 0)}</dd>
                </div>
              ) : (
                <div className="flex justify-between text-ink/70">
                  <dt>Discount</dt>
                  <dd>{formatINR(0)}</dd>
                </div>
              )}
              {(track.shippingFee ?? 0) > 0 ? (
                <div className="flex justify-between text-ink/70">
                  <dt>Shipping</dt>
                  <dd>{formatINR(track.shippingFee ?? 0)}</dd>
                </div>
              ) : (
                <div className="flex justify-between text-ink/70">
                  <dt>Shipping</dt>
                  <dd>Free</dd>
                </div>
              )}
              {(track.tax ?? 0) > 0 ? (
                <div className="flex justify-between text-ink/70">
                  <dt>Tax</dt>
                  <dd>{formatINR(track.tax ?? 0)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between font-medium">
                <dt>Total</dt>
                <dd>{formatINR(track.total)}</dd>
              </div>
            </dl>
          </div>
          <div className="space-y-5">
            <div>
              <p className="text-[11px] tracking-[0.14em] text-ink/70 uppercase">Delivery</p>
              {track.shipping ? (
                <p className="mt-2 text-sm leading-relaxed text-ink/65">
                  {track.shipping.name}
                  <br />
                  {track.shipping.line1}
                  {track.shipping.line2 ? (
                    <>
                      <br />
                      {track.shipping.line2}
                    </>
                  ) : null}
                  <br />
                  {track.shipping.city}, {track.shipping.state} {track.shipping.pincode}
                </p>
              ) : (
                <p className="mt-2 text-sm text-ink/70">No shipping details.</p>
              )}
            </div>
            <div>
              <p className="text-[11px] tracking-[0.14em] text-ink/70 uppercase">Payment</p>
              <p className="mt-2 text-sm text-ink/65">
                {track.paymentMethod === "cod" ? "Cash on Delivery" : "Online payment"} · {track.paymentStatus}
              </p>
            </div>
            {track.trackingNumber ? (
              <div>
                <p className="text-[11px] tracking-[0.14em] text-ink/70 uppercase">Courier</p>
                <p className="mt-2 text-sm text-ink/65">
                  {track.carrier} {track.trackingNumber}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
