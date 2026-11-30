"use client"

import { Download } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { GoldButton } from "@/components/GoldButton"
import { cn } from "@/lib/cn"
import { canIssueInvoice } from "@/lib/commerce/order-access"

export function DownloadInvoiceButton({
  orderNumber,
  status,
  paymentStatus,
  phone,
  variant = "outline",
  size = "md",
  appearance = "button",
  label = "Download invoice",
  className,
}: {
  orderNumber: string
  status?: string
  paymentStatus?: string
  phone?: string
  variant?: "solid" | "outline" | "glass" | "black"
  size?: "md" | "sm"
  appearance?: "button" | "inline"
  label?: string
  className?: string
}) {
  const [busy, setBusy] = useState(false)
  const ready = canIssueInvoice({ status, paymentStatus })

  const download = async () => {
    if (!ready) {
      toast.error("Invoice is available after the order is confirmed")
      return
    }
    setBusy(true)
    try {
      const q = phone ? `?phone=${encodeURIComponent(phone)}` : ""
      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/invoice${q}`, {
        credentials: "include",
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(body?.error || "Could not generate invoice")
      }
      const blob = await res.blob()
      const href = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = href
      a.download = `NOOR-E-DERMA-Invoice-${orderNumber}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(href)
      toast.success("Invoice downloaded")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not download invoice")
    } finally {
      setBusy(false)
    }
  }

  if (appearance === "inline") {
    return (
      <button
        type="button"
        disabled={!ready || busy}
        onClick={() => void download()}
        className={cn(
          "inline-flex items-center gap-1 text-[12px] font-medium text-sage-700 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:no-underline",
          className,
        )}
      >
        <Download size={13} />
        {busy ? "Preparing" : label}
      </button>
    )
  }

  return (
    <GoldButton
      type="button"
      variant={variant}
      size={size}
      loading={busy}
      disabled={!ready}
      className={className}
      onClick={() => void download()}
    >
      <Download size={size === "sm" ? 13 : 16} />
      {busy ? "Preparing" : label}
    </GoldButton>
  )
}
