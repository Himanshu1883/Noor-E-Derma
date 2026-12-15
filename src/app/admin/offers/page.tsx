"use client"

import { useEffect, useState } from "react"
import { Gift } from "lucide-react"
import { toast } from "sonner"
import { AdminBusy, AdminCard, AdminHeader, inputClass, labelClass, Thumb } from "@/components/admin/ui"
import { OfferSelect, useOffers } from "@/components/admin/OfferSelect"
import type { AdminProduct } from "@/components/admin/ProductForm"
import { api } from "@/lib/client"
import { formatINR } from "@/lib/format"
import { offerLabel, type Offer } from "@/lib/offers"

export default function OffersPage() {
  const { offers, setOffers } = useOffers()
  const [products, setProducts] = useState<AdminProduct[] | null>(null)
  const [buy, setBuy] = useState("1")
  const [free, setFree] = useState("1")
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    void api<{ products: AdminProduct[] }>("/api/admin/products")
      .then(data => setProducts(data.products))
      .catch(() => setFailed(true))
  }, [])

  async function apply(product: AdminProduct, offer: Offer | null) {
    setSaving(true)
    try {
      const data = await api<{ product: AdminProduct }>("/api/admin/products/" + product._id, {
        method: "PATCH", body: JSON.stringify({ offer }),
      })
      setProducts(list => list?.map(item => item._id === product._id ? data.product : item) ?? null)
      toast.success(product.name + (offer ? " · " + offerLabel(offer) : " · Offer removed"))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save offer")
    } finally {
      setSaving(false)
    }
  }

  const rule = { buy: Number(buy), free: Number(free) }
  const saved = offers.some(o => o.buy === rule.buy && o.free === rule.free)
  return (
    <div>
      <AdminHeader eyebrow="Promotions" title="Offers" description="Reward customers with extra units of the same product. No code required." />
      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <AdminCard className="p-5 sm:p-6">
          <h2 className="text-2xl">Product offers</h2>
          <p className="mt-1 text-sm text-ink/65">Choose one offer per product. Changes save immediately.</p>
          {failed ? <p role="alert">Could not load products. Refresh to retry.</p> : products == null ? <AdminBusy label="Loading products" /> : (
            <ul className="mt-4 divide-y divide-sage-100">
              {products.map(p => (
                <li key={p._id} className="flex flex-wrap items-center gap-3 py-4">
                  <Thumb src={p.images?.[0]?.src} alt={p.name} size="sm" />
                  <div className="min-w-40 flex-1">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-sm text-ink/65">{formatINR(p.price)} each · {p.stock} in stock{p.active === false && " · Archived"}</p>
                    {p.offer && <p className="mt-1 text-xs font-semibold text-sage-800">{p.offer.buy + p.offer.free} units for {formatINR(p.price * p.offer.buy)}</p>}
                  </div>
                  <div className="w-full sm:w-48">
                    <OfferSelect label={"Offer for " + p.name} value={p.offer} offers={offers} disabled={saving} onChange={o => void apply(p, o)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
        <AdminCard className="p-6">
          <h2 className="text-2xl">Create an offer</h2>
          <form onSubmit={async event => {
            event.preventDefault()
            if (saving || saved) return
            setSaving(true)
            try {
              await api("/api/admin/offers", { method: "POST", body: JSON.stringify(rule) })
              setOffers(current => [...current, rule])
              toast.success("Offer saved. Select it on a product to activate it.")
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not save offer")
            } finally {
              setSaving(false)
            }
          }}>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <label><span className={labelClass}>Buy</span><input required type="number" min="1" max="20" className={inputClass} value={buy} onChange={e => setBuy(e.target.value)} /></label>
              <label><span className={labelClass}>Get free</span><input required type="number" min="1" max="20" className={inputClass} value={free} onChange={e => setFree(e.target.value)} /></label>
            </div>
            <p className="my-4 flex items-center gap-2 rounded-xl bg-sage-50 p-3 text-sm font-semibold text-sage-800"><Gift size={16} />{offerLabel(rule)}</p>
            <button disabled={saving || saved} className="w-full rounded-full bg-sage-800 py-3 text-sm text-white disabled:opacity-60">{saved ? "Available in product offers" : "Save offer"}</button>
          </form>
          <h3 className="mt-6 font-semibold">How it works</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-4 text-sm leading-relaxed text-ink/70">
            <li>Enter how many units customers pay for and how many they receive free.</li>
            <li>Save the rule, then select it here or in Edit product. Choose No offer to stop it.</li>
            <li>Each complete group earns the bonus. Buy 2 Get 1 Free gives 2 free when customers buy 4.</li>
          </ol>
          <p className="mt-4 text-sm text-ink/70">All units count against stock. Coupons, tax and shipping thresholds use the paid amount.</p>
        </AdminCard>
      </div>
    </div>
  )
}
