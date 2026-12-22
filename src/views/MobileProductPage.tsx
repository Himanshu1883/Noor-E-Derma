"use client"


import { ArrowRight, ChevronDown, ChevronRight, Expand, Gift, Play, ShoppingBag, X } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { HomeProductCard } from "@/components/HomeProductCard"
import { Molecule } from "@/components/Molecule"
import { playProductVideo, ProductVideo } from "@/components/ProductVideo"
import { QuantityStepper } from "@/components/QuantityStepper"
import { StarRating } from "@/components/StarRating"
import { TrustBadges } from "@/components/TrustBadges"
import { WishButton } from "@/components/WishButton"
import { useAuth } from "@/context/AuthContext"
import { useCart } from "@/context/CartContext"
import { useUI } from "@/context/UIContext"
import { ingredients } from "@/data/ingredients"
import type { Product } from "@/data/products"
import { api } from "@/lib/client"
import { formatINR, savePercent } from "@/lib/format"
import { bonusUnits, lineSummary, offerLabel } from "@/lib/offers"
import { Reviews } from "@/sections/Reviews"

type Item = Product & { stock: number }
const action = "flex min-h-12 items-center justify-center gap-2 rounded-lg bg-sage-800 px-3 text-sm font-medium text-white disabled:opacity-50"

function Gallery({ product }: { product: Item }) {
  const [active, setActive] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const start = useRef(0)
  const strip = useRef<HTMLDivElement>(null)
  const images = product.images
  const image = images[active]
  if (!image) return null
  function select(index: number) {
    const next = Math.min(images.length - 1, Math.max(0, index))
    setActive(next)
    const button = strip.current?.children[next] as HTMLElement | undefined
    if (button && strip.current) {
      strip.current.scrollLeft = button.offsetLeft - (strip.current.clientWidth - button.clientWidth) / 2
      strip.current.scrollTop = button.offsetTop - (strip.current.clientHeight - button.clientHeight) / 2
    }
  }
  return (
    <div aria-label="Product gallery" role="region" className="product-gallery">
      <div className="relative h-[clamp(12rem,36svh,23rem)] overflow-hidden rounded-2xl bg-[#fcf4e9]"
        onTouchStart={e => { start.current = e.touches[0].clientX }}
        onTouchEnd={e => {
          const distance = start.current - e.changedTouches[0].clientX
          if (Math.abs(distance) > 50) select(active + Math.sign(distance))
        }}>
        {image.type === "video" ? (
          <ProductVideo media={image} videoRef={videoRef} />
        ) : (
          <button aria-label="Enlarge product image" className="size-full" onClick={() => dialog.current?.showModal()}>
            <img src={image.src} alt={image.alt || product.name} className="size-full object-contain"
              style={{ transform: image.scale ? "scale(" + image.scale + ")" : undefined, transformOrigin: image.position }} />
            <span className="absolute right-2 bottom-2 grid size-10 place-items-center rounded-full bg-white/90"><Expand size={17} /></span>
          </button>
        )}
        <WishButton product={product} size={42} className="absolute top-2 right-2 !shadow-none hover:!scale-100 active:!scale-100" />
        {product.offer && <span className="gallery-offer pointer-events-none absolute top-3 left-0 rounded-r-md bg-sage-800 px-3 py-1.5 text-xs font-semibold text-white">{offerLabel(product.offer)}</span>}
      </div>
      {images.length > 1 && (
        <div ref={strip} className="gallery-strip relative mt-2.5 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {images.map((item, index) => (
            <button key={index} aria-label={item.alt || "Gallery item " + (index + 1)} aria-pressed={index === active}
              onClick={() => {
                if (index === active) playProductVideo(videoRef.current)
                select(index)
              }}
              className="relative size-[clamp(44px,13vw,60px)] shrink-0 overflow-hidden rounded-lg border border-sage-100 bg-ivory aria-pressed:border-sage-800">
              {(item.type !== "video" || item.poster) && <img alt="" src={item.poster || item.src} className="size-full object-contain"
                style={{ transform: item.scale ? "scale(" + item.scale + ")" : undefined, transformOrigin: item.position }} />}
              {item.type === "video" && <span className="absolute inset-0 grid place-items-center bg-ink/40 text-white"><Play size={18} fill="currentColor" /></span>}
            </button>
          ))}
        </div>
      )}
      <dialog ref={dialog} aria-label="Product image" className="fixed inset-0 m-auto max-h-dvh w-full max-w-full bg-transparent backdrop:bg-black/90">
        <button aria-label="Close image" className="ml-auto mr-3 grid size-11 place-items-center rounded-full bg-white" onClick={() => dialog.current?.close()}><X size={20} /></button>
        {image.type !== "video" && <img src={image.src} alt={image.alt || product.name} className="max-h-[80dvh] w-full object-contain" />}
      </dialog>
    </div>
  )
}

function Purchase({ product }: { product: Item }) {
  const { lines, add } = useCart()
  const { openAuth, setCartOpen } = useUI()
  const { user } = useAuth()
  const router = useRouter()
  const [quantity, setQuantity] = useState(1)
  const [busy, setBusy] = useState(false)
  const [sticky, setSticky] = useState(false)
  const controls = useRef<HTMLDivElement>(null)
  const existing = lines.find(line => line.product.slug === product.slug)?.quantity ?? 0
  let remaining = 20 - existing
  while (remaining > 0 && existing + remaining + bonusUnits(product.offer, existing + remaining) > product.stock) remaining--
  const qty = Math.max(1, Math.min(quantity, remaining))
  const discount = savePercent(product.price, product.compareAt)
  const disabled = busy || remaining <= 0
  const label = remaining <= 0 ? existing ? "Bag limit reached" : "Sold out" : busy ? "Adding…" : "Add to Cart"
  const free = bonusUnits(product.offer, existing + qty) - bonusUnits(product.offer, existing)
  const summary = !existing ? lineSummary(product.offer, qty) : lineSummary(product.offer, existing + qty)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSticky(entry.boundingClientRect.bottom <= 0))
    if (controls.current) observer.observe(controls.current)
    return () => observer.disconnect()
  }, [])

  async function purchase(checkout: boolean) {
    if (disabled) return
    setBusy(true)
    try {
      if (!await add(product, qty)) return
      setCartOpen(!checkout)
      if (checkout) {
        if (user) router.push("/checkout")
        else openAuth("login", { next: "/checkout" })
      }
    } finally { setBusy(false) }
  }

  return (
    <>
      <div className="product-name mt-4 flex flex-wrap items-baseline gap-x-2">
        <h1 className="min-w-0 break-words text-[clamp(1.85rem,8vw,2.5rem)] leading-tight">{product.name}</h1>
        {product.netWeight && <span className="text-sm text-ink/65">{product.netWeight}</span>}
      </div>
      <p className="mt-1 text-sm text-ink/70">{product.tagline}</p>
      <StarRating className="mt-2" rating={product.rating} count={product.reviewCount} />
      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        <strong className="text-2xl font-semibold">{formatINR(product.price)}</strong>
        {discount > 0 && <s className="text-sm text-ink/60">{formatINR(product.compareAt!)}</s>}
        {discount > 0 && discount < 100 && <span className="text-sm font-semibold text-sage-600">{discount}% off</span>}
        <span className="text-xs text-ink/65">Inclusive of all taxes</span>
      </div>
      {product.offer && <div aria-live="polite" className="mt-3 flex items-center gap-3 rounded-xl border border-sage-100 bg-ivory px-3 py-2.5">
        <Gift className="shrink-0 text-gold-deep" size={22} />
        <div className="text-sm">
          <strong className="font-semibold">{offerLabel(product.offer)}</strong>
          <p className="text-[13px] text-ink/75">{remaining <= 0 ? "No more units available to add" : summary ? (existing ? "Bag after adding · " : "") + summary : "Free items are added automatically when you qualify."}</p>
        </div>
      </div>}
      <div ref={controls} className="product-actions mt-4 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">{product.offer ? "Paid quantity" : "Quantity"}
            {qty > 1 && <span className="block text-xs text-ink/70">{formatINR(product.price * qty)} total</span>}
          </span>
          <QuantityStepper value={qty} max={remaining} onChange={setQuantity} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button disabled={disabled} onClick={() => purchase(false)} className={action}><ShoppingBag size={16} />{label}</button>
          <button disabled={disabled} onClick={() => purchase(true)} className="min-h-12 rounded-lg border border-sage-800 text-sm font-medium disabled:opacity-50">Buy Now</button>
        </div>
      </div>
      {sticky && <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-sage-100 bg-white px-4 pt-2.5 pb-[max(.625rem,env(safe-area-inset-bottom))]">
        <div className="min-w-0">
          <p className="truncate text-xs text-ink/75">{product.name}</p>
          <strong className="text-sm">{formatINR(product.price * qty)}</strong>
          {free > 0 && remaining > 0 && <span className="ml-2 text-xs text-sage-600">+{free} free</span>}
        </div>
        <button disabled={disabled} className={action + " shrink-0"} onClick={() => purchase(false)}>{label}</button>
      </div>}
    </>
  )
}

function Details({ product }: { product: Item }) {
  return (
    <>
      <section className="px-4 py-7">
        <h2>Product details</h2>
        <p className="mt-3 leading-relaxed text-ink/75">{product.description}</p>
        {!!product.kitIncludes?.length && <div className="mt-5 rounded-xl bg-ivory p-4">
          <h3 className="font-pcard text-base">What’s included</h3>
          <ul className="mt-2 list-inside list-disc space-y-1 marker:text-gold-deep">{product.kitIncludes.map((item, i) => <li key={i}>{item}</li>)}</ul>
        </div>}
        {!!product.customFields?.length && <dl className="mt-4 divide-y divide-sage-100">
          {product.customFields.map((field, i) => <div key={i} className="flex flex-wrap justify-between gap-x-4 py-2">
            <dt className="text-ink/70">{field.label}</dt><dd className="font-medium">{field.value}</dd>
          </div>)}
        </dl>}
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {product.badges.map(badge => <li key={badge} className="rounded-full border border-sage-100 px-3 py-1.5 text-xs">{badge}</li>)}
        </ul>
        <div className="mt-5"><TrustBadges /></div>
      </section>

      {!!product.benefits.length && <section className="bg-[#fbf6ee] px-4 py-7">
        <h2>What it does</h2>
        <ul className="mt-3 divide-y divide-sage-100">
          {product.benefits.map((benefit, index) => <li key={index} className="flex gap-4 py-3 last:pb-0">
            <span aria-hidden className="font-display text-xl text-gold-deep">{String(index + 1).padStart(2, "0")}</span>
            <div><h3 className="font-pcard text-base">{benefit.label}</h3>
              <p className="mt-1 text-ink/70">{benefit.detail}</p></div>
          </li>)}
        </ul>
      </section>}

      {!!product.actives.length && <section className="px-4 pt-7">
        <p className="mb-1 text-[11px] font-semibold tracking-[.15em] text-gold-deep uppercase">Key ingredients</p>
        <h2>Clean <em className="text-gold-deep">science</em></h2>
        <p className="mt-2 text-ink/65">Named actives, as printed on the pack.</p>
        <div className="mt-4 divide-y divide-sage-100 border-y border-sage-100">
          {product.actives.map((active, index) => {
            const molecule = ingredients.find(item => item.name.toLowerCase() === active.name.toLowerCase())
            return <div key={index} className="flex items-center gap-4 py-3">
              {molecule && <Molecule kind={molecule.id} className="w-16 shrink-0" />}
              <div><h3 className="font-pcard text-base">{active.name}</h3><p className="mt-1 text-ink/70">{active.note}</p></div>
            </div>
          })}
        </div>
        <Link href="/ingredients" className="mt-2 inline-flex min-h-11 items-center gap-2 font-medium">Ingredient guide <ArrowRight size={15} /></Link>
      </section>}

      {!!product.howToUse.length && <section className="px-4 py-7">
        <h2>How to use</h2>
        <ol className="mt-5 space-y-5">
          {product.howToUse.map((step, i) => <li key={i} className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sage-50 font-medium">{step.step}</span>
            <div><h3 className="font-pcard text-base">{step.title}</h3><p className="mt-1 text-ink/75">{step.body}</p></div>
          </li>)}
        </ol>
      </section>}

      <Reviews productSlug={product.slug} instant />

      {!!product.faqs.length && <section className="px-4 pt-7">
        <h2 className="mb-3">Frequently asked questions</h2>
        {product.faqs.map((faq, i) => <details key={i} className="group border-b border-sage-100">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
            {faq.q}<ChevronDown size={17} className="shrink-0 group-open:rotate-180" />
          </summary>
          <p className="pb-4 leading-relaxed text-ink/75">{faq.a}</p>
        </details>)}
      </section>}
    </>
  )
}

export function MobileProductPage({ product }: { product?: Item | null }) {
  const [catalog, setCatalog] = useState<Item[]>([])
  useEffect(() => {
    void api<{ products: Item[] }>("/api/products?limit=48").then(data => setCatalog(data.products)).catch(() => {})
  }, [])
  const related = catalog.filter(item => item.slug !== product?.slug)
  if (!product) return <main className="bg-white px-4 py-16">This product is unavailable. <Link href="/shop" className="underline">Shop all</Link></main>
  return (
    <main className="store-home mobile-product mx-auto max-w-lg bg-white pb-8 text-[15px] [overflow-wrap:anywhere]">
      <div className="px-4">
        <nav aria-label="Breadcrumb" className="flex min-h-11 items-center gap-1.5 text-xs text-ink/65">
          <Link href="/">Home</Link><ChevronRight size={13} /><Link href="/shop">Shop</Link>
          <ChevronRight size={13} /><span className="truncate text-ink">{product.name}</span>
        </nav>
        <Gallery product={product} />
        <Purchase product={product} />
      </div>
      <Details product={product} />
      {!!related.length && <section className="px-4 pt-8">
        <h2 className="mb-4">Pairs well with</h2>
        <div className="grid grid-cols-2 gap-x-3 gap-y-6">
          {related.map(item => <HomeProductCard key={item.slug} product={item} />)}
        </div>
      </section>}
    </main>
  )
}
