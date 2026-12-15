export type Offer = { buy: number; free: number }

export function offerLabel(offer: Offer) {
  return "Buy " + offer.buy + " Get " + offer.free + " Free"
}

export function bonusUnits(offer: Offer | null | undefined, paid: number) {
  return offer ? Math.floor(paid / offer.buy) * offer.free : 0
}

export function lineSummary(offer: Offer | null | undefined, paid: number) {
  const free = bonusUnits(offer, paid)
  return free ? paid + " paid + " + free + " free · " + (paid + free) + " total" : ""
}

export function cartSignature(lines: { product: { slug: string; price: number; offer?: Offer | null }; quantity: number }[]) {
  return JSON.stringify(lines.map(({ product, quantity }) =>
    [product.slug, product.price, quantity, bonusUnits(product.offer, quantity)]))
}
