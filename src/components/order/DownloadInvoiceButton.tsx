"use client"

import { Download, Eye } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { GoldButton } from "@/components/GoldButton"
import { cn } from "@/lib/cn"
import { canIssueInvoice, invoiceApiPath, invoicePreviewPath } from "@/lib/commerce/order-access"

export function DownloadInvoiceButton({
  orderNumber,
  status,
  paymentStatus,
  phone,
  variant = "outline",
  size = "md",
  appearance = "button",
  label = "Download invoice",
  previewLabel = "Preview",
  showPreview = true,
  className,
  from,
}: {
  orderNumber: string
  status?: string
  paymentStatus?: string
  phone?: string
  variant?: "solid" | "outline" | "glass" | "black"
  size?: "md" | "sm"
  appearance?: "button" | "inline"
  label?: string
  previewLabel?: string
  showPreview?: boolean
  className?: string
  from?: string
}) {
  const [busy, setBusy] = useState(false)
  const ready = canIssueInvoice({ status, paymentStatus })
  const pathname = usePathname()
  const previewHref = invoicePreviewPath(orderNumber, phone, from || pathname)

  const download = async () => {
    if (!ready) {
      toast.error("Invoice is available after the order is confirmed")
      return
    }
    setBusy(true)
    try {
      const res = await fetch(invoiceApiPath(orderNumber, { phone }), { credentials: "include" })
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

  const previewClass = cn(
    "inline-flex items-center gap-1 text-[12px] font-medium text-sage-700 hover:underline",
    !ready && "pointer-events-none cursor-not-allowed opacity-40 hover:no-underline",
  )

  if (appearance === "inline") {
    return (
      <span className={cn("inline-flex flex-row flex-nowrap items-center gap-3", className)}>
        {showPreview ? (
          <Link href={previewHref} className={previewClass} aria-disabled={!ready}>
            <Eye size={13} />
            {previewLabel}
          </Link>
        ) : null}
        <button
          type="button"
          disabled={!ready || busy}
          onClick={() => void download()}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-sage-700 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:no-underline"
        >
          <Download size={13} />
          {busy ? "Preparing" : label}
        </button>
      </span>
    )
  }

  const icon = size === "sm" ? 13 : 16

  return (
    <>
      {showPreview ? (
        ready ? (
          <GoldButton to={previewHref} variant={variant === "solid" ? "outline" : variant} size={size} className={className}>
            <Eye size={icon} />
            {previewLabel}
          </GoldButton>
        ) : (
          <GoldButton type="button" variant={variant === "solid" ? "outline" : variant} size={size} disabled className={className}>
            <Eye size={icon} />
            {previewLabel}
          </GoldButton>
        )
      ) : null}
      <GoldButton
        type="button"
        variant={variant}
        size={size}
        loading={busy}
        disabled={!ready}
        className={className}
        onClick={() => void download()}
      >
        <Download size={icon} />
        {busy ? "Preparing" : label}
      </GoldButton>
    </>
  )
}
