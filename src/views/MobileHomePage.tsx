"use client"

import { ArrowRight, ChevronDown, Headphones, PackageSearch, Truck } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { homeFaqs } from "@/data/faq"
import { NAV_PRIMARY } from "@/data/site"
import { Reviews } from "@/sections/Reviews"
import { MobileBrandIntro, MobileResults, MobileScience } from "@/sections/MobileShowcase"
import { api } from "@/lib/client"
import type { Product } from "@/data/products"
import { CardsSkeleton } from "@/components/Skeleton"
import { HomeProductCard } from "@/components/HomeProductCard"

const grid = "grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5"

type Item = Product & { stock: number }

const sets = [
  { slug: "tan-eraser-kit", label: "Ritual Kit", contents: "Tan Eraser lotion, travel bottle, jar, brush and mixing bowl." },
  { slug: "glow-duo", label: "Glow Duo", contents: "Daily Detox Face Wash and Tan Eraser." },
]
const routines = [
  { slug: "daily-detox-face-wash", label: "Face Wash" },
  { slug: "tan-eraser", label: "Tan Eraser" },
]

function ProductSection({ products, guide = false }: { products: Item[]; guide?: boolean }) {
  const [choice, setChoice] = useState("")
  const options = guide ? routines : sets
  const available = options.filter(option => products.some(p => p.slug === option.slug && (!guide || p.howToUse.length)))
  const selection = available.find(option => option.slug === choice) ?? available[0]
  const product = products.find(item => item.slug === selection?.slug)
  if (!product) return null
  const photo = product.images.find(image => image.type !== "video")
  const title = guide ? "How to use" : "Inside the sets"
  return (
    <section id={guide ? "routine" : "sets"} className={guide ? "scroll-mt-20 bg-[#fbf6ee]" : "scroll-mt-20"}>
      <div className="mx-auto max-w-lg px-4 py-8">
        <h2>{title}</h2>
        {available.length > 1 && (
          <div role="group" aria-label={title} className="mt-3 flex border-b border-sage-100">
            {available.map(({ slug, label }) => (
              <button key={slug} aria-pressed={slug === product.slug} onClick={() => setChoice(slug)}
                className="min-h-11 flex-1 border-b-2 border-transparent text-sm text-ink/70 aria-pressed:border-sage-800 aria-pressed:font-semibold aria-pressed:text-ink">
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="mt-5" aria-live="polite">
          {guide ? (
            <>
              <div className="flex items-center gap-3">
                {photo && <img alt="" loading="lazy" className="size-20 rounded-lg object-contain" src={photo.src} />}
                <div>
                  <h3 className="font-pcard text-base">{product.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink/70">{product.actives.map(active => active.name).join(" · ")}</p>
                </div>
              </div>
              <ol className="my-5 space-y-3">
                {product.howToUse.map((step, index) => (
                  <li key={index} className="flex items-start gap-3 text-[15px] leading-6">
                    <span aria-hidden className="font-display text-xl leading-6 text-gold-deep">{String(index + 1).padStart(2, "0")}</span>
                    {step.body || step.title}
                  </li>
                ))}
              </ol>
              <p className="text-[13px] text-ink/70">Patch test first and follow the directions on your pack.</p>
              <Link href="/how-to-use" className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium">Full routine guide <ArrowRight size={16} /></Link>
            </>
          ) : (
            <HomeProductCard key={product.slug} product={product}
              contents={product.kitIncludes?.join(" · ") || sets.find(set => set.slug === product.slug)?.contents} />
          )}
        </div>
      </div>
    </section>
  )
}

function OrderHelp() {
  return (
    <nav aria-label="Order help" className="grid grid-cols-3 border-t border-sage-100 bg-ivory px-2 py-2">
      {[
        { href: "/track-order", label: "Track order", icon: PackageSearch },
        { href: "/policies/shipping", label: "Shipping", icon: Truck },
        { href: "/contact", label: "Contact us", icon: Headphones },
      ].map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className="flex flex-col items-center gap-2 py-2 text-[13px] font-medium">
          <Icon size={23} strokeWidth={1.5} aria-hidden />{label}
        </Link>
      ))}
    </nav>
  )
}

function useCollection(ready: boolean) {
  const [products, setProducts] = useState<Item[] | null>()
  useEffect(() => {
    if (!ready) return
    let active = true
    void api<{ products: Item[] }>("/api/products?limit=4")
      .then(data => { if (active) setProducts(data.products) })
      .catch(() => { if (active) setProducts(null) })
    return () => { active = false }
  }, [ready])

  return products
}

function Collection({ products }: { products: Item[] | null | undefined }) {
  if (products === undefined) return <CardsSkeleton count={2} />
  if (!products) return <p>We couldn’t load the collection. <Link className="underline" href="/shop">Try the shop</Link></p>
  if (!products.length) return <p>There are no products available right now.</p>
  return (
    <div className={grid}>
      {products.map(product => <HomeProductCard key={product.slug} product={product} />)}
    </div>
  )
}

function FeaturedProducts() {
  const track = useRef<HTMLDivElement>(null)
  const [activeSlide, setActiveSlide] = useState(0)
  const cta = "mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-sage-800 px-3 text-[13px] font-medium text-white"

  useEffect(() => {
    const el = track.current
    if (!el) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let visible = false
    let timer: number | undefined
    const pause = () => window.clearTimeout(timer)
    const schedule = () => {
      pause()
      if (!visible || document.hidden || motion.matches || el.matches(":focus-within")) return
      timer = window.setTimeout(() => {
        el.scrollTo({ left: el.scrollLeft < el.clientWidth / 2 ? el.clientWidth : 0, behavior: "smooth" })
        schedule()
      }, 4000)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5
      schedule()
    }, { threshold: 0.5 })
    observer.observe(el)
    document.addEventListener("visibilitychange", schedule)
    motion.addEventListener("change", schedule)
    el.addEventListener("focusin", pause)
    el.addEventListener("focusout", schedule)
    el.addEventListener("pointerdown", pause)
    el.addEventListener("pointerup", schedule)
    el.addEventListener("pointercancel", schedule)
    return () => {
      pause()
      observer.disconnect()
      document.removeEventListener("visibilitychange", schedule)
      motion.removeEventListener("change", schedule)
      el.removeEventListener("focusin", pause)
      el.removeEventListener("focusout", schedule)
      el.removeEventListener("pointerdown", pause)
      el.removeEventListener("pointerup", schedule)
      el.removeEventListener("pointercancel", schedule)
    }
  }, [])

  return (
    <section aria-label="Featured products" aria-roledescription="carousel" className="relative">
      <div ref={track} onScroll={({ currentTarget }) => setActiveSlide(currentTarget.scrollLeft >= currentTarget.clientWidth / 2 ? 1 : 0)}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link href="/product/glow-duo" className="home-banner w-full shrink-0 snap-start">
          <img src="/assets/hero-1-noor-duo.jpg" fetchPriority="high" alt="Tan Eraser and Daily Detox Face Wash" width="1024" height="576" />
          <div className="relative">
            <h1 className="leading-[0.97]">The Glow<br /> Duo</h1>
            <span className={cta}>Shop duo <ArrowRight size={16} /></span>
          </div>
        </Link>
        <Link href="/product/tan-eraser-kit" className="home-banner home-kit w-full shrink-0 snap-start">
          <img src="/assets/tan-eraser-kit.jpg" fetchPriority="low" alt="Tan Eraser lotion, travel bottle, jar, brush and mixing bowl" width="1024" height="576" />
          <div className="relative">
            <h2>Tan Eraser<br />Ritual Kit</h2>
            <span className={cta}>Shop kit <ArrowRight size={16} /></span>
          </div>
        </Link>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-2.5 flex items-center justify-center gap-1.5">
        {[0, 1].map(index => (
          <span key={index} className={activeSlide === index
            ? "size-2 rounded-full bg-sage-800/80 ring-1 ring-white/80"
            : "size-1.5 rounded-full bg-white/60 ring-1 ring-sage-800/40"} />
        ))}
      </div>
    </section>
  )
}

export function MobileHomePage({ ready }: { ready: boolean }) {
  const products = useCollection(ready)
  const singles = products?.filter(product => !sets.some(set => set.slug === product.slug))
  return (
    <main className="store-home bg-white md:min-h-svh md:invisible">
      <nav aria-label="Shop by product" className="flex justify-evenly border-b border-sage-100 text-[clamp(12px,3.4vw,15px)] font-medium">
        {NAV_PRIMARY.slice(0, 4).map(link => (
          <Link key={link.href} href={link.href} className="flex min-h-11 items-center px-1">{link.label}</Link>
        ))}
      </nav>

      <FeaturedProducts />

      <section id="shop" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-5 pb-9">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2>Shop skincare</h2>
          <Link href="/shop" className="flex min-h-11 items-center gap-1.5 text-sm font-medium">View all <ArrowRight size={16} /></Link>
        </div>
        <Collection products={singles?.length ? singles : products} />
      </section>

      <MobileResults />
      {ready && <Reviews instant />}
      {products && !!singles?.length && <ProductSection products={products} />}
      {products && <ProductSection products={products} guide />}
      <MobileScience />

      <section id="faq" className="mx-auto grid max-w-7xl scroll-mt-20 gap-4 px-4 pt-9 pb-1">
        <h2>Frequently asked questions</h2>
        <div>
          {homeFaqs.map(({ q, a }) => (
            <details key={q} className="group border-b border-sage-100 last:border-b-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 font-medium [&::-webkit-details-marker]:hidden">
                {q}<ChevronDown size={18} className="group-open:rotate-180" />
              </summary>
              <p className="pb-5 text-[15px] leading-relaxed text-ink/75">{a}</p>
            </details>
          ))}
        </div>
      </section>
      <MobileBrandIntro />
      <OrderHelp />
    </main>
  )
}
