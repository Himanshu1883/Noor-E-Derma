"use client"

import { Heart } from "lucide-react"
import Link from "next/link"
import { AccountCard, AccountTitle, EmptyState, primary, thumbSrc } from "@/components/account/ui"
import { CardsSkeleton } from "@/components/Skeleton"
import { WishButton } from "@/components/WishButton"
import { useWishlist } from "@/context/WishlistContext"
import { formatINR } from "@/lib/format"
import { offerLabel } from "@/lib/offers"

export default function WishlistPage() {
  const { products, ready } = useWishlist()

  return (
    <>
      <AccountTitle title="My wishlist">
        {ready && <span className="text-sm text-ink/70">{products.length} {products.length === 1 ? "item" : "items"}</span>}
      </AccountTitle>
      {!ready ? <CardsSkeleton label="Loading wishlist" /> : products.length ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-5">
          {products.map(product => (
            <li key={product.slug} className="relative min-w-0">
              <Link href={"/product/" + product.slug} className="block">
                <span className="relative block aspect-square overflow-hidden rounded-2xl border border-sage-100 bg-white">
                  <img src={thumbSrc(product.images) || undefined} alt="" className="size-full object-contain" />
                  {product.offer && <span className="absolute bottom-0 left-0 rounded-tr-xl bg-sage-800 px-2 py-1 text-[11px] font-medium text-white">{offerLabel(product.offer)}</span>}
                </span>
                <p className="mt-3 text-sm font-medium sm:text-base">{product.name}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm font-semibold">
                  {formatINR(product.price)}
                  {product.compareAt && product.compareAt > product.price ? <s className="text-xs font-normal text-ink/60">{formatINR(product.compareAt)}</s> : null}
                </p>
              </Link>
              <WishButton product={product} size={40} className="absolute top-2 right-2" />
            </li>
          ))}
        </ul>
      ) : (
        <AccountCard>
          <EmptyState icon={Heart} title="Your wishlist is empty">
            <p className="max-w-xs text-sm text-ink/75">Tap the heart on a product to save it here.</p>
            <Link className={primary} href="/shop">Browse skincare</Link>
          </EmptyState>
        </AccountCard>
      )}
    </>
  )
}
