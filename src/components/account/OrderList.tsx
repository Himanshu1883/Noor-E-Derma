"use client"

import { ChevronRight, Package, ShoppingBag } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { action, EmptyState, formatDate, primary, StatusChip } from "@/components/account/ui"
import { RowsSkeleton } from "@/components/Skeleton"
import { api } from "@/lib/client"
import { formatINR } from "@/lib/format"

type Order = {
  _id: string
  orderNumber: string
  status: string
  total: number
  createdAt: string
  trackingNumber?: string
  lines?: { name?: string; image?: string; quantity?: number }[]
}

export function OrderList({ preview = false }: { preview?: boolean }) {
  const [orders, setOrders] = useState<Order[] | null>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    api<{ orders: Order[] }>("/api/orders")
      .then(data => { if (active) setOrders(data.orders) })
      .catch(() => { if (active) setOrders(null) })
    return () => { active = false }
  }, [attempt])

  if (orders === undefined) return <RowsSkeleton label="Loading orders" count={preview ? 1 : 3} />
  if (!orders) return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 text-sm">
      Couldn’t load your orders.
      <button className={action} onClick={() => { setOrders(undefined); setAttempt(value => value + 1) }}>Try again</button>
    </div>
  )
  if (!orders.length) return preview ? (
    <div className="flex flex-1 flex-wrap items-center gap-x-2 text-sm text-ink/70 md:flex-col md:flex-nowrap md:justify-center md:gap-3 md:pb-4">
      <span className="hidden size-12 place-items-center rounded-full bg-ivory text-gold-deep md:grid"><ShoppingBag size={22} strokeWidth={1.5} /></span>
      <p>No orders yet.</p>
      <Link href="/shop" className="font-medium text-gold-deep underline underline-offset-2">Shop skincare</Link>
    </div>
  ) : (
    <EmptyState icon={ShoppingBag} title="No orders yet">
      <Link className={primary} href="/shop">Shop skincare</Link>
    </EmptyState>
  )

  return (
    <ul className="-my-1 divide-y divide-sage-100">
      {(preview ? orders.slice(0, 4) : orders).map(order => {
        const first = order.lines?.[0]
        const count = order.lines?.reduce((total, line) => total + (line.quantity ?? 0), 0) ?? 0
        return (
          <li key={order._id} className="py-4 first:pt-2 last:pb-2">
            <Link href={"/account/orders/" + order.orderNumber} className="group block">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-medium text-ink/70">#{order.orderNumber} · {formatDate(order.createdAt)}</span>
                <StatusChip status={order.status} />
              </div>
              <div className="flex items-center gap-3">
                <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-ivory text-gold-deep sm:size-16">
                  {first?.image ? <img src={first.image} alt="" className="size-full object-contain" /> : <Package size={22} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-snug group-hover:underline">{first?.name || "Order details"}</p>
                  <p className="mt-1 text-[13px] text-ink/70">{count} {count === 1 ? "item" : "items"} · <span className="font-medium text-ink">{formatINR(order.total)}</span></p>
                  {!preview && order.trackingNumber && <p className="mt-1 text-xs text-ink/70">Tracking number {order.trackingNumber}</p>}
                </div>
                <ChevronRight size={17} className="shrink-0 text-gold-deep" />
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
