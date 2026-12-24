"use client"

import { BadgeCheck, ChevronDown, ChevronUp, X } from "lucide-react"
import Link from "next/link"
import { useRef, useState } from "react"
import { WishButton } from "@/components/WishButton"
import { useCart } from "@/context/CartContext"
import { useUI } from "@/context/UIContext"
import { MEDIA } from "@/data/media-map"
import { useDrawer } from "@/hooks/useDrawer"
import type { StoreMedia } from "@/hooks/useStoreMedia"
import { formatINR, savePercent } from "@/lib/format"

export function ProductLink({ item, close }: { item: StoreMedia; close?: () => void }) {
  const { product } = item
  const cover = product.images.find(image => image.type !== "video")
  const discount = savePercent(product.price, product.compareAt)
  return (
    <Link href={"/product/" + product.slug} onClick={close} className="reel-info">
      {cover && <img src={cover.src} alt="" loading="lazy" onError={e => {
        const fallback = Object.keys(MEDIA).find(path => MEDIA[path] === cover.src)
        if (fallback && e.currentTarget.getAttribute("src") !== fallback) e.currentTarget.src = fallback
        else e.currentTarget.hidden = true
      }} />}
      <div className="min-w-0">
        <p className="line-clamp-2 leading-snug">{product.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-1 leading-tight">
          <strong className="font-medium">{formatINR(product.price)}</strong>
          {discount > 0 && <><s className="text-[.88em] opacity-65">{formatINR(product.compareAt!)}</s>
            {discount < 100 && <span className="text-[.85em] font-medium text-green-700">{discount}% off</span>}</>}
        </div>
      </div>
    </Link>
  )
}

export function ReelCart({ item, close }: { item: StoreMedia; close?: () => void }) {
  const { product } = item
  const { add } = useCart()
  const { setCartOpen } = useUI()
  const [busy, setBusy] = useState(false)
  const soldOut = product.stock < (product.offer?.buy === 1 ? 1 + product.offer.free : 1)
  return (
    <button type="button" disabled={busy || soldOut}
      className="reel-cart min-h-11 w-full rounded-xl bg-sage-800 px-2 text-sm font-medium text-white disabled:opacity-60"
      onClick={async () => {
        setBusy(true)
        try {
          if (await add(product)) {
            close?.()
            setCartOpen(true)
          }
        } finally { setBusy(false) }
      }}>
      {soldOut ? "Sold out" : busy ? "Adding…" : "Add to Cart"}
    </button>
  )
}

export function ResultImage({ item }: { item: StoreMedia }) {
  return (
    <div className="flex size-full flex-col justify-center bg-ivory">
      <img loading="lazy" src={item.src} alt={item.product.name + (item.second ? " before" : " customer result")}
        className={item.second ? "h-1/2 w-full object-contain" : "size-full object-contain"} />
      {item.second && <img loading="lazy" src={item.second} alt={item.product.name + " after"} className="h-1/2 w-full object-contain" />}
    </div>
  )
}

export function Verified() {
  return <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[11px] font-medium text-sage-800">
    <BadgeCheck size={14} className="fill-sage-800 text-white" /> Verified
  </span>
}

type PlayerProps = {
  items: StoreMedia[]
  index: number
  step: (dir: number) => void
  close: () => void
}

export function ReelPlayer({ items, index, step, close }: PlayerProps) {
  const dialog = useDrawer(true)
  const start = useRef(0)
  const [muted, setMuted] = useState(true)
  const item = items[index]
  const control = "grid size-11 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/30"
  return (
    <dialog ref={dialog} data-lenis-prevent aria-label="Shop this story" className="reel-dialog"
      onCancel={e => { e.preventDefault(); close() }}
      onClick={e => { if (e.target === dialog.current) close() }}
      onKeyDown={e => {
        if (e.target instanceof HTMLVideoElement) return
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault()
          step(e.key === "ArrowDown" ? 1 : -1)
        }
      }}>
      <div className="reel-viewer">
        <div className="relative min-h-0 flex-1 touch-none"
          onTouchStart={e => { start.current = e.touches[0].clientY }}
          onTouchEnd={e => {
            const dy = start.current - e.changedTouches[0].clientY
            if (Math.abs(dy) > 55) step(Math.sign(dy))
          }}>
          {item.video ? <video key={item.src} className="size-full object-contain"
            autoPlay playsInline controls loop muted={muted} poster={item.poster} src={item.src}
            aria-label={item.product.name + " video"} onVolumeChange={e => setMuted(e.currentTarget.muted)} />
            : <ResultImage item={item} />}
          {item.verified && <Verified />}
          <button type="button" aria-label="Close viewer" className={control + " absolute right-3 top-3"} onClick={close}><X /></button>
          {items.length > 1 && <div className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col items-center gap-2">
            <button type="button" aria-label="Previous story" className={control} onClick={() => step(-1)}><ChevronUp /></button>
            <span aria-live="polite" className="rounded-full bg-black/60 px-2 py-1 text-xs text-white">{index + 1} / {items.length}</span>
            <button type="button" aria-label="Next story" className={control} onClick={() => step(1)}><ChevronDown /></button>
          </div>}
        </div>
        <div className="shrink-0 px-4">
          <div className="flex items-center gap-4">
            <ProductLink item={item} close={close} />
            <WishButton product={item.product} size={44} />
          </div>
          <ReelCart item={item} close={close} />
        </div>
      </div>
    </dialog>
  )
}
