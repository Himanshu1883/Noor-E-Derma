"use client"

import { LockKeyhole, Package } from "lucide-react"
import { MastercardMark, RazorpayLogo, RupayMark, UpiMark, VisaMark } from "@/components/pay/PayMarks"
import { formatINR } from "@/lib/format"

type Method = "razorpay" | "cod"

export function PaymentPanel({
  method, onMethod, total, pending, disabled, onlineEnabled, codEnabled,
}: {
  method: Method
  onMethod: (method: Method) => void
  total: number
  pending: boolean
  disabled: boolean
  onlineEnabled: boolean
  codEnabled: boolean
}) {
  const online = method === "razorpay"
  const choices = [
    { id: "razorpay", title: "Pay online", hint: "UPI, cards, netbanking or wallets", enabled: onlineEnabled },
    { id: "cod", title: "Cash on delivery", hint: "Pay the courier when your order arrives", enabled: codEnabled },
  ] as const

  return (
    <section className="rounded-2xl border border-sage-100 bg-white px-4 py-5 sm:p-6">
      <h2 className="text-2xl" id="payment-title">Payment</h2>
      <fieldset aria-labelledby="payment-title" disabled={pending} className="mt-4 space-y-3">
        {choices.map(({ id, title, hint, enabled }) => enabled && (
          <label key={id} className="block cursor-pointer rounded-xl border border-sage-100 px-3 py-3.5 has-checked:border-gold-deep has-checked:bg-ivory sm:px-4">
            <span className="flex items-center gap-2.5">
              <input name="paymentMethod" type="radio" value={id} checked={method === id} onChange={() => onMethod(id)}
                className="size-4 shrink-0 accent-sage-800" />
              <span className="flex-1 text-sm font-medium">{title}</span>
              {id === "razorpay" ? <RazorpayLogo className="h-5 w-[5.25rem]" /> : <Package size={19} strokeWidth={1.6} />}
            </span>
            <span className="mt-1 ml-[1.625rem] block text-xs leading-relaxed text-ink/70">{hint}</span>
            {id === "razorpay" && (
              <span role="img" aria-label="Razorpay, UPI, Visa, Mastercard and RuPay"
                className="mt-3 grid max-w-72 grid-cols-4 gap-1.5 sm:ml-[1.625rem] [&>span]:grid [&>span]:h-9 [&>span]:place-items-center [&>span]:rounded-lg [&>span]:border [&>span]:border-sage-100 [&>span]:bg-white">
                <span><UpiMark /></span>
                <span><VisaMark className="h-3 w-8" /></span>
                <span><MastercardMark className="size-6" /></span>
                <span><RupayMark className="h-3 w-10" /></span>
              </span>
            )}
          </label>
        ))}
      </fieldset>
      {onlineEnabled && online && (
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink/75">
          <LockKeyhole size={15} className="mt-0.5 shrink-0" />
          <span>Enter your payment details in the Razorpay window that opens next.</span>
        </p>
      )}
      {!onlineEnabled && !codEnabled ? (
        <p role="status" className="rounded-xl bg-ivory p-4 text-sm">Checkout is temporarily paused. Please try again later.</p>
      ) : (
        <button type="submit" disabled={disabled || (online ? !onlineEnabled : !codEnabled)}
          className="mt-5 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-sage-800 px-3 text-[15px] font-medium text-white disabled:opacity-60">
          {online && <LockKeyhole size={16} />}
          {pending ? "Placing order…" : (online ? "Pay securely" : "Place order") + " · " + formatINR(total)}
        </button>
      )}
    </section>
  )
}
