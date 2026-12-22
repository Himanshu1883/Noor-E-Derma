"use client"

import Link from "next/link"
import { useState } from "react"
import { WishButton } from "@/components/WishButton"
import { useCart } from "@/context/CartContext"
import { useUI } from "@/context/UIContext"
import type { Product } from "@/data/products"
import { formatINR, savePercent } from "@/lib/format"
import { bonusUnits, offerLabel } from "@/lib/offers"

export function HomeProductCard({ product, contents, shop, onAdminEdit }: {
  product: Product & { stock: number }
  contents?: string
  shop?: boolean
  onAdminEdit?: () => void
}) {
  const { add } = useCart()
  const { setCartOpen, openQuickView } = useUI()
  const [busy, setBusy] = useState(false)
  const cover = product.images.find(image => image.type !== "video" && image.src)
  const discount = savePercent(product.price, product.compareAt)
  const soldOut = product.stock < 1 + bonusUnits(product.offer, 1)
  const label = product.offer ? offerLabel(product.offer) : discount && discount < 100 ? discount + "% off" : ""
  const content = (
    <>
      <div className={`relative overflow-hidden rounded-xl bg-[#fcf4e9] ${contents ? "aspect-video" : "aspect-square"}`}>
        {cover && <img className="size-full object-contain" src={cover.src} alt="" />}
        {label && <span className="absolute bottom-0 left-0 rounded-tr-lg bg-sage-800 px-2 py-1 text-[11px] font-semibold text-white sm:px-3 sm:text-xs">{label}</span>}
      </div>
      <h3 className={`font-pcard mt-3 leading-tight sm:text-lg ${contents ? "text-lg" : "text-[15px]"}`}>{product.name}</h3>
    </>
  )

  return (
    <article className="relative flex min-w-0 flex-col">
      {product.hasDetailPage
        ? <Link href={"/product/" + product.slug}>{content}</Link>
        : <button className="text-left" onClick={() => openQuickView(product)}>{content}</button>}
      <WishButton product={product} className="absolute top-1.5 right-1.5 !shadow-none hover:!scale-100 active:!scale-100" />
      {onAdminEdit && <button className="absolute top-2 left-2 rounded-md bg-sage-800 px-3 py-2 text-xs text-white" onClick={onAdminEdit}>Edit</button>}
      {shop && <p className="mt-1 text-xs text-ink/65">{product.netWeight || (product.isBundle ? "210 ml + 100 ml" : product.kitIncludes?.length ? product.kitIncludes.length + "-piece kit" : "")}</p>}
      {contents && <p className="mt-1.5 text-sm leading-relaxed text-ink/75">{contents}</p>}
      <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1.5 pb-3 text-base font-semibold sm:text-lg">
        {formatINR(product.price)}
        {discount > 0 && <s className="text-sm font-normal text-ink/60">{formatINR(product.compareAt!)}</s>}
      </p>
      <button
        className="min-h-11 w-full rounded-lg bg-sage-800 px-2 text-sm font-medium text-white hover:bg-ink disabled:opacity-60"
        disabled={busy || soldOut}
        onClick={async () => {
          setBusy(true)
          try { if (await add(product)) setCartOpen(true) } finally { setBusy(false) }
        }}>
        {soldOut ? "Sold out" : busy ? "Adding…" : "Add to Cart"}
      </button>
      {shop && (product.hasDetailPage
        ? <Link className="grid min-h-11 place-items-center text-sm font-medium" href={"/product/" + product.slug}>View Details</Link>
        : <button className="min-h-11 text-sm font-medium" onClick={() => openQuickView(product)}>Quick View</button>)}
    </article>
  )
}
