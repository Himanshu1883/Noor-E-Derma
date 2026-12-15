"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { api } from "@/lib/client"
import { offerLabel, type Offer } from "@/lib/offers"
import { inputClass } from "@/components/admin/ui"

export function useOffers() {
  const [offers, setOffers] = useState<Offer[]>([{ buy: 1, free: 1 }])
  useEffect(() => {
    void api<{ offers: Offer[] }>("/api/admin/offers")
      .then(data => setOffers(data.offers))
      .catch(() => toast.error("Could not load saved offers"))
  }, [])
  return { offers, setOffers }
}

export function OfferSelect({ value, offers, onChange, label, disabled }: {
  value?: Offer | null
  offers: Offer[]
  onChange: (offer: Offer | null) => void
  label: string
  disabled?: boolean
}) {
  const selected = value ? offerLabel(value) : ""
  const choices = value && !offers.some(o => offerLabel(o) === selected) ? [value, ...offers] : offers
  return (
    <select className={inputClass} aria-label={label} disabled={disabled} value={selected}
      onChange={e => onChange(choices.find(o => offerLabel(o) === e.target.value) ?? null)}>
      <option value="">No offer</option>
      {choices.map(o => <option key={offerLabel(o)}>{offerLabel(o)}</option>)}
    </select>
  )
}
