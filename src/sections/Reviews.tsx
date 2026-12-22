"use client"

import { ArrowLeft, ArrowRight, BadgeCheck, ShoppingBag } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { CardsSkeleton } from "@/components/Skeleton"
import { useCart } from "@/context/CartContext"
import { useUI } from "@/context/UIContext"
import type { Product } from "@/data/products"
import type { MediaReview } from "@/lib/reviews"
import { api } from "@/lib/client"
import { formatINR, savePercent } from "@/lib/format"

type Item = Product & { stock: number }
type Feed = { reviews: MediaReview[]; products: Item[] }

function ReviewCard({ review, product }: { review: MediaReview; product: Item }) {
  const { add } = useCart()
  const { setCartOpen } = useUI()
  const [busy, setBusy] = useState(false)
  const discount = savePercent(product.price, product.compareAt)
  const cover = product.images.find(img => img.type !== "video")
  const soldOut = product.stock < (product.offer?.buy === 1 ? 1 + product.offer.free : 1)
  return (
    <article className="glass w-[min(78vw,300px)] shrink-0 snap-start rounded-[26px] p-2.5 sm:w-[calc((100%-1rem)/2)] sm:max-w-[330px] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]">
      <div className="relative flex aspect-[9/14] flex-col overflow-hidden rounded-[19px] bg-sage-50">
        {review.video ? (
          <video className="size-full bg-black object-contain" controls muted playsInline loop preload={review.poster ? "none" : "metadata"}
            aria-label={product.name + " customer video"} poster={review.poster} src={review.src}
            onPlay={e => {
              const video = e.currentTarget
              video.closest("section")?.querySelectorAll("video").forEach(other => { if (other !== video) other.pause() })
            }} />
        ) : (
          <>
            <img loading="lazy" src={review.src} alt={product.name + (review.second ? " before" : " customer result")}
              className={review.second ? "h-1/2 w-full object-cover" : "size-full object-contain"} />
            {review.second && <img loading="lazy" src={review.second} alt={product.name + " after"} className="h-1/2 w-full border-t-2 border-white object-cover" />}
          </>
        )}
        {review.verified && <span className="pointer-events-none absolute top-3 left-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-sage-800 shadow-sm">
          <BadgeCheck size={15} className="fill-sage-800 text-white" /> Verified
        </span>}
      </div>
      <Link href={"/product/" + product.slug} className="flex items-center gap-3 px-1 py-3">
        {cover && <img src={cover.src} loading="lazy" alt="" className="size-13 rounded-xl bg-white object-contain" />}
        <div className="min-w-0">
          <h3 className="truncate !font-sans !text-sm !font-medium">{product.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-semibold">
            {formatINR(product.price)}
            {discount > 0 && <><s className="text-xs font-normal text-ink/50">{formatINR(product.compareAt!)}</s><span className="text-xs text-sage-600">{discount}% off</span></>}
          </div>
        </div>
      </Link>
      <button disabled={busy || soldOut} className="flex w-full items-center justify-center gap-2 rounded-full bg-sage-800 py-3 text-sm font-medium text-white transition hover:bg-ink disabled:opacity-60"
        onClick={async () => {
          setBusy(true)
          try { if (await add(product)) setCartOpen(true) } finally { setBusy(false) }
        }}>
        <ShoppingBag size={16} /> {soldOut ? "Sold out" : busy ? "Adding…" : "Add to Cart"}
      </button>
    </article>
  )
}

export function Reviews({ productSlug, instant = false }: { productSlug?: string; instant?: boolean }) {
  const [feed, setFeed] = useState<Feed | null>()
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })
  useEffect(() => {
    let active = true
    setFeed(undefined)
    void api<Feed>("/api/reviews" + (productSlug ? "?product=" + encodeURIComponent(productSlug) : ""))
      .then(data => { if (active) setFeed(data) }).catch(() => { if (active) setFeed(null) })
    return () => { active = false }
  }, [productSlug])

  useEffect(() => {
    const el = track.current
    if (!el) return
    const update = () => setEdges({ start: el.scrollLeft < 2, end: el.scrollWidth - el.clientWidth - el.scrollLeft < 2 })
    const resize = new ResizeObserver(update)
    resize.observe(el)
    const videos = Array.from(el.querySelectorAll("video"))
    const visible = new Set<HTMLVideoElement>()
    const playVisible = () => {
      if (document.hidden) {
        videos.forEach(video => video.pause())
        return
      }
      if (videos.some(video => !video.paused)) return
      const video = videos.find(item => visible.has(item))
      if (!video) return
      video.muted = true
      video.playsInline = true
      void video.play().catch(() => { /* Native controls remain available when autoplay is blocked. */ })
    }
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement
        if (entry.intersectionRatio >= 0.5) visible.add(video)
        else {
          visible.delete(video)
          video.pause()
        }
      }
      playVisible()
    }, { threshold: [0, 0.5] })
    document.addEventListener("visibilitychange", playVisible)
    el.querySelectorAll("video").forEach(video => visibility.observe(video))
    el.addEventListener("scroll", update)
    return () => {
      resize.disconnect()
      visibility.disconnect()
      document.removeEventListener("visibilitychange", playVisible)
      el.removeEventListener("scroll", update)
    }
  }, [feed])

  if (feed === undefined) return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <CardsSkeleton label="Loading reviews" />
    </div>
  )
  if (!feed?.reviews.length) return null
  return (
    <section id="reviews" aria-label="Customer reviews" className="dewy-sage mt-16 py-16 md:py-20">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-7 flex items-center justify-between gap-3">
          <h2 className="text-[clamp(2rem,4vw,3.6rem)] leading-none font-medium">Customer <span className="gold-text italic">reviews</span></h2>
          {!(edges.start && edges.end) && <div className="flex gap-2">
            {[-1, 1].map(dir => <button key={dir} aria-label={dir < 0 ? "Previous review" : "Next review"}
              disabled={dir < 0 ? edges.start : edges.end}
              className="glass grid size-11 place-items-center rounded-full text-sage-800 hover:bg-white disabled:opacity-40"
              onClick={() => {
                const el = track.current
                if (el?.firstElementChild) el.scrollBy({ left: dir * (el.firstElementChild.getBoundingClientRect().width + 16), behavior: instant ? "instant" : "smooth" })
              }}>{dir < 0 ? <ArrowLeft size={19} /> : <ArrowRight size={19} />}</button>)}
          </div>}
        </div>
        <div ref={track} className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4 [scrollbar-width:none]">
          {feed.reviews.map(review => {
            const product = feed.products.find(p => p._id === review.productId)
            return product && <ReviewCard key={review._id} product={product} review={review} />
          })}
        </div>
      </div>
    </section>
  )
}
