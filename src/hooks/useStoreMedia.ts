"use client"

import { useEffect, useState } from "react"
import { productDemos } from "@/data/productDemos"
import type { Product } from "@/data/products"
import { api } from "@/lib/client"
import type { MediaReview } from "@/lib/reviews"

type Item = Product & { stock: number }
type Feed = { products: Item[]; reviews: MediaReview[]; demos?: Item[] }
export type StoreMedia = Pick<MediaReview, "src" | "second" | "poster" | "video" | "verified"> & { product: Item }

function assemble({ products, reviews, demos = [] }: Feed, slug?: string) {
  const items: StoreMedia[] = []
  const seen = new Set<string>()
  function add(item: StoreMedia) {
    if (seen.has(item.src)) return
    seen.add(item.src)
    items.push(item)
  }
  function gallery(product: Item) {
    for (const image of product.images) {
      if (image.type !== "video") continue
      if (product.slug !== slug && !Object.values(productDemos).some(demo => demo.src === image.src)) continue
      add({ product, src: image.src, poster: image.poster, video: true, verified: false })
    }
  }
  const current = demos.find(product => product.slug === slug)
  if (current) gallery(current)
  for (const review of reviews) {
    const product = products.find(item => item._id === review.productId)
    if (product) add({ ...review, product })
  }
  for (const product of demos) if (product !== current) gallery(product)
  // Keep verified customer footage with the photo reviews as well as in the video row.
  const results = items.filter(item => !item.video || item.verified)
  return {
    videos: items.filter(item => item.video),
    results: results.some(item => !item.video) ? results : [],
  }
}

export function useStoreMedia(slug?: string, ready = true) {
  const [media, setMedia] = useState<ReturnType<typeof assemble>>()
  useEffect(() => {
    if (!ready) return
    let cancelled = false
    const query = slug ? "?demos=1&product=" + encodeURIComponent(slug) : ""
    void api<Feed>("/api/reviews" + query)
      .then(feed => { if (!cancelled) setMedia(assemble(feed, slug)) })
      .catch(() => { if (!cancelled) setMedia({ videos: [], results: [] }) })
    return () => { cancelled = true }
  }, [slug, ready])
  return media
}
