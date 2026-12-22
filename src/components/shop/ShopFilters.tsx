"use client"

import { ArrowUpDown, Check, ChevronUp, SlidersHorizontal, X } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { collections, type Collection } from "@/data/collections"
import { useDrawer } from "@/hooks/useDrawer"
import { SORT_OPTIONS, type ShopSort } from "@/lib/shop"

type FilterProps = {
  collection?: Collection
  sort: ShopSort
  onSort: (sort: ShopSort) => void
}

const categories = [
  { slug: "", label: "All products" },
  ...collections.map(c => ({ slug: c.slug, label: c.slug === "combos" ? "Combos" : c.title + " " + c.accent })),
]
const row = "flex min-h-12 w-full items-center justify-between gap-2 rounded-xl px-4 text-left text-[15px] text-ink hover:bg-ivory aria-[current=page]:bg-sage-50 aria-pressed:bg-sage-50 lg:min-h-10 lg:px-2.5 lg:text-[13px]"

function Categories({ collection, close }: { collection?: Collection; close?: () => void }) {
  return (
    <nav aria-label="Product categories" className="space-y-1">
      {categories.map(({ slug, label }) => {
        const active = slug === (collection?.slug ?? "")
        return (
          <Link key={slug} href={slug ? "/shop/" + slug : "/shop"} onClick={close}
            className={row} aria-current={active ? "page" : undefined}>
            {label}
            {active && <Check size={17} className="text-gold-deep" />}
          </Link>
        )
      })}
    </nav>
  )
}

function SortOptions({ sort, onSort }: FilterProps) {
  return (
    <div className="space-y-1" role="group" aria-label="Sort products">
      {SORT_OPTIONS.map(({ id, label }) => (
        <button key={id} type="button" className={row} aria-pressed={sort === id} onClick={() => onSort(id)}>
          {label}
          {sort === id && <Check size={17} className="text-gold-deep" />}
        </button>
      ))}
    </div>
  )
}

export function ShopFilters(props: FilterProps) {
  return (
    <div className="rounded-2xl border border-sage-100 bg-white p-3">
      <h2 className="mb-2 px-2 pt-1 text-xl">Category</h2>
      <Categories collection={props.collection} />
      <h2 className="mt-4 mb-2 border-t border-sage-100 px-2 pt-4 text-xl">Sort by</h2>
      <SortOptions {...props} />
    </div>
  )
}

export function ShopFilterBar({ collection, sort, onSort }: FilterProps) {
  const [panel, setPanel] = useState<"filters" | "sort" | null>(null)
  const [atFooter, setAtFooter] = useState(false)
  const dialog = useDrawer(panel !== null)
  const close = () => setPanel(null)
  const category = categories.find(c => c.slug === collection?.slug)?.label
  const sortLabel = SORT_OPTIONS.find(option => option.id === sort)?.label
  const sortTitle = { featured: "Sort by", az: "A – Z", za: "Z – A", "price-asc": "Low to high", "price-desc": "High to low" }[sort]
  const trigger = "flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-medium focus-visible:outline-white"

  useEffect(() => {
    const footer = document.getElementById("store-footer")
    if (!footer) return
    const observer = new IntersectionObserver(([entry]) => setAtFooter(entry.isIntersecting))
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      {!atFooter && (
        <div role="group" aria-label="Product controls"
          className="fixed bottom-[max(.875rem,env(safe-area-inset-bottom))] left-1/2 z-40 grid w-[min(19.75rem,calc(100%-2rem))] -translate-x-1/2 grid-cols-[1fr_1px_1.2fr] items-center rounded-full border border-white/20 bg-sage-800 p-1 text-white shadow-[0_5px_22px_#26180638]">
          <button type="button" aria-haspopup="dialog" aria-expanded={panel === "filters"} aria-controls="shop-options"
            aria-label={category ? "Filters, " + category : "Filters"} className={trigger} onClick={() => setPanel("filters")}>
            <SlidersHorizontal size={17} className="shrink-0 text-sage-200" />
            <span className="truncate">{category ?? "Filters"}</span>
          </button>
          <span className="h-5 bg-white/25" />
          <button type="button" aria-haspopup="dialog" aria-expanded={panel === "sort"} aria-controls="shop-options"
            aria-label={"Sort products, " + sortLabel} className={trigger} onClick={() => setPanel("sort")}>
            <ArrowUpDown size={17} className="shrink-0 text-sage-200" />
            <span className="truncate">{sortTitle}</span>
            <ChevronUp size={15} className="shrink-0" />
          </button>
        </div>
      )}
      <dialog id="shop-options" ref={dialog} aria-labelledby="shop-panel-title" data-lenis-prevent
        onCancel={close} onClick={event => { if (event.target === event.currentTarget) close() }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-clip bg-transparent text-ink backdrop:bg-ink/40">
        {panel && <div className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[90dvh] max-w-lg flex-col rounded-t-3xl bg-white pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-sage-200" />
          <div className="flex shrink-0 items-center justify-between border-b border-sage-100 py-2 pr-3 pl-6">
            <h2 id="shop-panel-title" className="text-2xl">{panel === "filters" ? "Shop by category" : "Sort by"}</h2>
            <button type="button" aria-label="Close options" onClick={close} className="grid size-11 place-items-center rounded-full hover:bg-ivory">
              <X size={20} />
            </button>
          </div>
          <div data-scroll-area className="min-h-0 overflow-y-auto overscroll-contain px-3 pt-3">
            {panel === "filters" ? <Categories collection={collection} close={close} /> : (
              <SortOptions sort={sort} onSort={next => { onSort(next); close() }} />
            )}
          </div>
        </div>}
      </dialog>
    </>
  )
}
