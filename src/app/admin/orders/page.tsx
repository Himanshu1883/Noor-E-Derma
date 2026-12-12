"use client"

import { Search, ShoppingBag, Truck } from "lucide-react"
import { Fragment, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import {
  AdminBusy,
  AdminCard,
  AdminHeader,
  EmptyState,
  fieldClass,
  formatDateTime,
  Pill,
  prettyStatus,
  statusTone,
  Thumb,
} from "@/components/admin/ui"
import { DownloadInvoiceButton } from "@/components/order/DownloadInvoiceButton"
import { api } from "@/lib/client"
import { formatINR } from "@/lib/format"

type Order = {
  _id: string
  orderNumber: string
  email: string
  name: string
  phone?: string
  status: string
  paymentStatus: string
  failedPaymentIds?: string[]
  refunds?: { refundId: string; amountPaise: number; status: string }[]
  total: number
  trackingNumber?: string
  carrier?: string
  createdAt?: string
  lines?: { name?: string; slug?: string; image?: string; quantity?: number; price?: number }[]
  shipping?: { city?: string; state?: string; pincode?: string }
}

const STATUSES = ["pending_payment", "paid", "confirmed", "packed", "shipped", "delivered", "cancelled", "refunded"]

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [q, setQ] = useState("")
  const [filter, setFilter] = useState("all")
  const [openId, setOpenId] = useState<string | null>(null)
  const load = () => api<{ orders: Order[] }>("/api/admin/orders").then((d) => setOrders(d.orders))
  useEffect(() => {
    const open = new URLSearchParams(window.location.search).get("open")
    if (open) setQ(open)
    void load()
  }, [])
  useEffect(() => {
    if (!orders?.length) return
    const open = new URLSearchParams(window.location.search).get("open")
    if (!open) return
    const match = orders.find((o) => o.orderNumber === open)
    if (match) setOpenId(match._id)
  }, [orders])

  const update = async (id: string, body: Record<string, string>) => {
    try {
      await api(`/api/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify(body) })
      toast.success("Order updated")
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed")
    }
  }

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (orders ?? []).filter((o) => {
      if (filter !== "all" && o.status !== filter) return false
      if (!needle) return true
      return [o.orderNumber, o.email, o.name, o.phone].join(" ").toLowerCase().includes(needle)
    })
  }, [orders, q, filter])

  const list = orders ?? []

  return (
    <div>
      <AdminHeader
        eyebrow="Fulfillment"
        title="Orders"
        description="Every checkout with customer, line items, payment, and shipping. Expand a row to ship with tracking."
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {["all", ...STATUSES].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`rounded-full px-3 py-1.5 text-[11px] tracking-wide uppercase ${
                filter === s ? "bg-sage-800 text-white" : "bg-white text-ink/55 ring-1 ring-sage-100"
              }`}
            >
              {prettyStatus(s)}
              {s !== "all" ? ` ${list.filter((o) => o.status === s).length}` : ` ${list.length}`}
            </button>
          ))}
        </div>
        <label className="relative w-full max-w-xs">
          <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink/35" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, email, name" className={`${fieldClass} pl-9`} />
        </label>
      </div>

      {orders == null ? (
        <AdminBusy label="Loading orders" />
      ) : (
      <AdminCard className="mt-4 overflow-hidden">
        {visible.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="bg-sage-50/60 text-[11px] tracking-[0.16em] text-ink/45 uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="font-medium">Customer</th>
                  <th className="font-medium">Items</th>
                  <th className="font-medium">Status</th>
                  <th className="font-medium">Pay</th>
                  <th className="font-medium">Total</th>
                  <th className="pr-4 font-medium whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => (
                  <Fragment key={o._id}>
                    <tr className="border-t border-sage-50">
                      <td className="px-4 py-3">
                        <p className="font-medium">{o.orderNumber}</p>
                        <p className="text-[11px] text-ink/45">{formatDateTime(o.createdAt)}</p>
                      </td>
                      <td>
                        <p>{o.name}</p>
                        <p className="text-[12px] text-ink/45">{o.email}</p>
                      </td>
                      <td>
                        <div className="flex -space-x-2">
                          {(o.lines ?? []).slice(0, 3).map((line, i) => (
                            <Thumb key={`${o._id}-img-${i}`} src={line.image} alt={line.name} size="sm" />
                          ))}
                        </div>
                        <p className="mt-1 text-[11px] text-ink/45">{o.lines?.reduce((s, l) => s + (l.quantity ?? 0), 0) || 0} items</p>
                      </td>
                      <td>
                        <select
                          value={o.status}
                          onChange={(e) => void update(o._id, { status: e.target.value })}
                          className="rounded-full bg-ivory px-2 py-1 text-[12px] ring-1 ring-sage-100"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {prettyStatus(s)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <Pill tone={statusTone(o.paymentStatus)}>{prettyStatus(o.paymentStatus)}</Pill>
                        {!!o.failedPaymentIds?.length && <p className="text-xs">{o.failedPaymentIds.length} failed payment attempt(s)</p>}
                        {o.refunds?.map((refund) => (
                          <p className="text-xs" key={refund.refundId}>
                            Refund {refund.status} · ₹{(refund.amountPaise / 100).toFixed(2)} · {refund.refundId}
                          </p>
                        ))}
                      </td>
                      <td className="font-medium">{formatINR(o.total)}</td>
                      <td className="pr-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-3">
                          <DownloadInvoiceButton
                            orderNumber={o.orderNumber}
                            status={o.status}
                            paymentStatus={o.paymentStatus}
                            appearance="inline"
                            label="Download"
                          />
                          <span className="text-sage-100">|</span>
                          <button
                            type="button"
                            className="text-[12px] font-medium text-sage-700 hover:underline"
                            onClick={() => setOpenId(openId === o._id ? null : o._id)}
                          >
                            {openId === o._id ? "Close" : "Details"}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {openId === o._id ? (
                      <tr className="border-t border-sage-50 bg-ivory/70">
                        <td colSpan={7} className="px-4 py-5">
                          <div className="grid gap-6 lg:grid-cols-2">
                            <div>
                              <p className="text-[11px] tracking-[0.16em] text-ink/40 uppercase">Items</p>
                              <ul className="mt-3 space-y-2">
                                {(o.lines ?? []).map((line, i) => (
                                  <li key={`${o._id}-line-${i}`} className="flex items-center gap-3">
                                    <Thumb src={line.image} alt={line.name} />
                                    <div className="min-w-0 flex-1">
                                      {line.slug ? (
                                        <a href={`/product/${line.slug}`} className="text-sm hover:text-sage-800 hover:underline" target="_blank" rel="noreferrer">
                                          {line.name}
                                        </a>
                                      ) : (
                                        <p className="text-sm">{line.name}</p>
                                      )}
                                      <p className="text-[12px] text-ink/45">
                                        Qty {line.quantity} · {formatINR(line.price ?? 0)}
                                      </p>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="space-y-4">
                              <div>
                                <p className="text-[11px] tracking-[0.16em] text-ink/40 uppercase">Ship to</p>
                                <p className="mt-2 text-sm text-ink/70">
                                  {o.shipping?.city || "—"}
                                  {o.shipping?.state ? `, ${o.shipping.state}` : ""} {o.shipping?.pincode || ""}
                                </p>
                                <p className="mt-0.5 text-[12px] text-ink/50">{o.phone}</p>
                              </div>
                              {o.trackingNumber ? (
                                <p className="text-sm text-ink/70">
                                  {o.carrier} · {o.trackingNumber}
                                </p>
                              ) : null}
                              <form
                                className="flex flex-wrap items-center gap-2"
                                onSubmit={(e) => {
                                  e.preventDefault()
                                  const form = new FormData(e.currentTarget)
                                  void update(o._id, {
                                    trackingNumber: String(form.get("trackingNumber") || ""),
                                    carrier: String(form.get("carrier") || "Delhivery"),
                                    status: "shipped",
                                  })
                                }}
                              >
                                <input name="carrier" defaultValue={o.carrier || "Delhivery"} placeholder="Carrier" className={`${fieldClass} w-36`} />
                                <input name="trackingNumber" defaultValue={o.trackingNumber} required placeholder="Tracking number" className={`${fieldClass} min-w-[11rem] flex-1`} />
                                <button type="submit" className="inline-flex h-10 items-center gap-1 rounded-full bg-sage-800 px-4 text-[12px] text-white">
                                  <Truck size={13} /> Ship
                                </button>
                              </form>
                              {["cancelled", "pending_payment", "refunded"].includes(o.status) ? (
                                <button
                                  type="button"
                                  className="text-[12px] text-red-700 hover:underline"
                                  onClick={async () => {
                                    if (!confirm(`Delete order ${o.orderNumber}?`)) return
                                    try {
                                      await api(`/api/admin/orders/${o._id}`, { method: "DELETE" })
                                      toast.success("Order deleted")
                                      setOpenId(null)
                                      await load()
                                    } catch (e) {
                                      toast.error(e instanceof Error ? e.message : "Could not delete")
                                    }
                                  }}
                                >
                                  Delete order
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<ShoppingBag size={22} />}
            title="No orders yet"
            body="When a customer pays, the order, pack shots, and shipping details will show here."
          />
        )}
      </AdminCard>
      )}
    </div>
  )
}
