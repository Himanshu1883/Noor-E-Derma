"use client"

import { ArrowRight, Check, FlaskConical } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { Molecule } from "@/components/Molecule"
import { ingredients, type Ingredient } from "@/data/ingredients"
import type { Active } from "@/data/products"
import { cn } from "@/lib/cn"

const packs: Record<string, { slug: string; image: string }> = {
  "Daily Detox": { slug: "daily-detox-face-wash", image: "/assets/card-daily-detox.jpg" },
  "Tan Eraser": { slug: "tan-eraser", image: "/assets/card-tan-eraser.jpg" },
  "Ritual Kit": { slug: "tan-eraser-kit", image: "/assets/tan-eraser-kit.jpg" },
}

type Entry = { name: string; info?: Ingredient; note?: string }

function productEntries(actives: Active[]): Entry[] {
  return actives.flatMap(({ name, note }) => {
    // A bundle can list several actives together under one product name.
    const matches = name.split(/[+,]/).map(part =>
      ingredients.find(item => item.name.toLowerCase() === part.trim().toLowerCase()),
    )
    if (matches.every(item => item !== undefined)) {
      return matches.map(info => ({ name: info.name, info, note }))
    }
    return [{ name, note }]
  })
}

function FoundIn({ names }: { names: string[] }) {
  return (
    <div className="mt-4 border-t border-sage-200/60 pt-3">
      <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-gold-deep">Found in</p>
      <div className="mt-1 flex flex-wrap gap-x-4">
        {names.map(name => {
          const pack = packs[name]
          return (
            <Link key={name} href={`/product/${pack.slug}`}
              className="inline-flex min-h-12 items-center gap-1.5 text-[13px] font-medium hover:underline sm:text-sm">
              <Image width={36} height={40} src={pack.image} alt="" className="h-10 w-9 rounded-md bg-white object-contain" />
              {name} <ArrowRight size={14} aria-hidden />
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function Ingredients({ actives, expanded = false }: { actives?: Active[]; expanded?: boolean }) {
  const [index, setIndex] = useState(0)
  const entries: Entry[] = actives ? productEntries(actives) : ingredients.map(info => ({ name: info.name, info }))
  const active = entries[index] ?? entries[0]
  if (!active) return null
  const { info } = active

  return (
    <section id="ingredients" aria-labelledby="science-heading"
      className={cn("scroll-mt-20 px-4 py-7 md:scroll-mt-28 md:bg-ivory md:px-8 md:py-16", actives && "md:mt-20")}>
      <div className="mx-auto max-w-lg md:max-w-5xl">
        <div className="mb-5 text-center md:mb-9">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.18em] text-gold-deep">
            {actives ? "Key ingredients" : "Clean science"}
          </p>
          <h2 id="science-heading" className="!text-[clamp(1.6rem,7.4vw,2.4rem)] leading-tight md:!text-5xl">
            {actives ? <>Clean <em className="text-gold-deep">science</em></> :
              <>Six actives. <em className="text-gold-deep">Zero</em> mystery.</>}
          </h2>
          {expanded && <p className="mt-2 text-sm text-ink/70">Choose an ingredient to see which products contain it.</p>}
        </div>

        <div className="grid gap-3 md:grid-cols-2 md:items-center md:gap-8">
          <div role="group" aria-label="Select an ingredient"
            className={cn("grid gap-2 md:gap-3", entries.length === 1 ? "grid-cols-1" :
              entries.length === 2 || entries.length === 4 ? "grid-cols-2" : "grid-cols-3")}>
            {entries.map((entry, i) => (
              <button key={i} type="button" aria-pressed={active === entry} aria-controls="ingredient-detail"
                onClick={() => setIndex(i)}
                className="relative flex min-w-0 flex-col items-center justify-center rounded-xl border border-sage-100 bg-white px-1 pb-3 pt-1.5 text-[clamp(.75rem,3.35vw,.9rem)] font-medium [overflow-wrap:anywhere] hover:border-gold aria-pressed:border-gold-deep aria-pressed:bg-[#fff6e1] aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-gold-deep md:py-4 md:text-sm">
                {active === entry && <Check size={16} strokeWidth={3} aria-hidden className="absolute right-1.5 top-1.5 rounded-full bg-sage-800 p-0.5 text-white" />}
                {entry.info ? (
                  <Molecule kind={entry.info.id} className="h-14 max-w-full md:h-20" />
                ) : <FlaskConical size={28} aria-hidden className="my-3.5 text-gold-deep" />}
                {entry.name}
              </button>
            ))}
          </div>

          <div id="ingredient-detail" aria-live="polite" aria-atomic="true"
            className="rounded-2xl bg-linear-to-br from-[#fcf3e2] to-[#fcf9f3] px-4 py-4 md:px-7 md:py-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-[1.65rem] leading-tight md:text-4xl">{active.name}</h3>
              {info && <span className="rounded-full bg-white/85 px-2.5 py-1 text-xs font-medium text-gold-deep">{info.aka}</span>}
            </div>
            {info && <>
              {expanded && <p className="mt-2 text-sm font-medium">{info.benefit}</p>}
              <p className="mt-2 text-sm leading-relaxed text-ink/80 md:text-base">{info.detail}</p>
            </>}
            {active.note && <p className="mt-2 text-sm font-medium text-ink/80">{active.note}</p>}
            {!actives && info && <FoundIn names={info.foundIn} />}
            {actives && <Link href="/ingredients" className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:underline">
              Ingredient guide <ArrowRight size={15} aria-hidden />
            </Link>}
          </div>
        </div>
      </div>
    </section>
  )
}
