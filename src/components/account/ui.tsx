"use client"

import { CheckCircle2, type LucideIcon } from "lucide-react"
import type { PublicAddress } from "@/lib/auth/types"
import type { ReactNode } from "react"
import { cn } from "@/lib/cn"

export const fieldClass =
  "block min-h-11 w-full min-w-0 rounded-xl border border-sage-200 bg-white px-3 py-2 text-base font-normal text-ink outline-none focus:border-gold-deep focus:ring-2 focus:ring-gold/15 sm:text-sm"
export const labelClass = "grid min-w-0 gap-1.5 text-[13px] font-medium text-ink/80"
export const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sage-800 px-5 text-sm font-medium text-white hover:bg-ink disabled:opacity-60"
export const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-sage-200 bg-white px-4 text-sm font-medium hover:bg-ivory disabled:opacity-60"
export const action = "inline-flex min-h-11 shrink-0 items-center justify-center gap-1 text-[13px] font-medium text-gold-deep hover:underline disabled:opacity-60"

export function AccountTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-4xl leading-tight sm:text-[2.65rem]">{title}</h1>
      {children}
    </div>
  )
}

export function SectionHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-x-2">
      <h2 className="text-2xl leading-tight">{title}</h2>
      {children}
    </div>
  )
}

export function Verification({ verified }: { verified: boolean }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800"><CheckCircle2 size={14} /> Email verified</span>
  ) : <span className="text-xs font-medium text-amber-800">Email verification pending</span>
}

export function AddressText({ address }: { address: PublicAddress }) {
  return (
    <address className="text-sm leading-relaxed not-italic">
      <p className="font-medium">{address.name}</p>
      <p className="mt-1 text-ink/75">{[address.line1, address.line2].filter(Boolean).join(", ")}<br />
        {address.city}, {address.state} {address.pincode}</p>
      <p className="mt-2 text-ink/75">{address.phone}</p>
    </address>
  )
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-9 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-ivory text-gold-deep"><Icon size={24} strokeWidth={1.5} /></span>
      <h2 className="text-2xl">{title}</h2>
      {children}
    </div>
  )
}

export function AccountCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-sage-100 bg-white p-4 sm:p-6", className)}>
      {children}
    </section>
  )
}

export function initials(name?: string) {
  const parts = (name || "?").trim().split(/\s+/).slice(0, 2)
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?"
}

export function formatDate(value?: string | Date | null) {
  if (!value) return "—"
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value))
}

export function thumbSrc(images?: { src?: string; type?: string }[] | null, fallback?: string) {
  if (fallback) return fallback
  if (!images?.length) return ""
  const still = images.find((img) => img.type !== "video" && img.src)
  return still?.src || images[0]?.src || ""
}

export function orderLabel(status: string) {
  if (status === "delivered") return "Delivered"
  if (status === "shipped") return "Shipped"
  if (status === "cancelled") return "Cancelled"
  if (status === "refunded") return "Refunded"
  if (status === "pending_payment") return "Payment pending"
  if (status === "packed") return "Packed"
  if (status === "confirmed") return "Confirmed"
  if (status === "paid") return "Paid"
  return "Processing"
}

export function orderTone(status: string) {
  if (status === "delivered") return "bg-emerald-50 text-emerald-700"
  if (status === "shipped") return "bg-[#f6edd4] text-gold-deep"
  if (status === "cancelled" || status === "refunded") return "bg-red-50 text-red-700"
  if (status === "pending_payment") return "bg-amber-50 text-amber-800"
  return "bg-amber-50 text-amber-800"
}

export function StatusChip({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium", orderTone(status))}>
      {orderLabel(status)}
    </span>
  )
}
