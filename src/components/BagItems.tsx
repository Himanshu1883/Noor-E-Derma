"use client"

import { Gift, Trash2 } from "lucide-react"
import { QuantityStepper } from "@/components/QuantityStepper"
import type { CartLine } from "@/context/CartContext"
import { formatINR } from "@/lib/format"
import { lineSummary, offerLabel } from "@/lib/offers"

export function BagItems({ lines, busy, onChange }: {
  lines: CartLine[]
  busy: boolean
  onChange: (line: CartLine, quantity: number) => void
}) {
  return (
    <ul className="divide-y divide-sage-100" aria-busy={busy}>
      {lines.map(line => {
        const { product, quantity } = line
        const image = product.images.find(i => i.type !== "video" && i.src)
        return (
          <li key={line.productId || product.slug} className="flex items-start gap-3 py-4">
            {image && <img src={image.src} alt="" className="size-[clamp(4rem,19vw,5.25rem)] shrink-0 rounded-xl bg-[#fbf6ee] object-contain" />}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 text-sm">
                <p className="min-w-24 flex-1 font-medium leading-snug [overflow-wrap:anywhere]">{product.name}</p>
                <strong className="font-semibold tabular-nums">{formatINR(product.price * quantity)}</strong>
              </div>
              {product.netWeight && <p className="mt-1 text-xs text-ink/65">{product.netWeight}</p>}
              {product.offer && <div className="mt-2 flex items-start gap-1.5 text-xs text-sage-600">
                <Gift size={15} className="shrink-0" />
                <span><strong className="block font-semibold">{offerLabel(product.offer)}</strong>
                  {lineSummary(product.offer, quantity) || "Buy " + product.offer.buy + " to qualify"}
                </span>
              </div>}
              <div inert={busy} className="mt-2 flex flex-wrap items-center justify-between gap-1 aria-disabled:opacity-60" aria-disabled={busy}>
                <QuantityStepper value={quantity} max={20} onChange={value => onChange(line, value)} />
                <button type="button" aria-label={"Remove " + product.name} onClick={() => onChange(line, 0)}
                  className="grid size-11 place-items-center rounded-full text-ink/65 hover:bg-sage-50 hover:text-ink">
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
