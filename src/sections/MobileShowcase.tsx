"use client"

import { ArrowRight, Check, Clock3, Sun, UsersRound } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { Molecule } from "@/components/Molecule"
import { brandIntro } from "@/data/brandIntro"
import { ASSETS } from "@/data/config"
import { ingredients } from "@/data/ingredients"

const facts = [
  { icon: Clock3, label: "20 minutes" },
  { icon: Sun, label: "Face & body" },
  { icon: UsersRound, label: "Men & women" },
]

const productLinks: Record<string, string> = {
  "Daily Detox": "/product/daily-detox-face-wash",
  "Tan Eraser": "/product/tan-eraser",
  "Ritual Kit": "/product/tan-eraser-kit",
}

const eyebrow = "mb-2 text-[11px] font-semibold uppercase tracking-[.18em] text-gold-deep"

export function MobileBrandIntro() {
  return (
    <section id="intro" aria-labelledby="intro-heading"
      className="scroll-mt-16 bg-linear-to-b from-white to-ivory px-2 pt-3 pb-4 text-center text-ink">
      <div className="mx-auto max-w-lg">
        <h2 id="intro-heading" className="!text-[clamp(1.6rem,7vw,2rem)]">
          {brandIntro.lead} <em className="text-gold-deep">{brandIntro.accent}</em>
        </h2>
        <p className="mt-0.5 text-[13px] text-ink/75">{brandIntro.message}</p>
        <ul className="mt-3 grid grid-cols-3 divide-x divide-sage-200">
          {brandIntro.pillars.map(({ title, sub }) => (
            <li key={title} className="flex min-w-0 flex-col items-center px-1">
              <strong className="text-[clamp(.75rem,3.35vw,.95rem)] font-medium">{title}</strong>
              <span className="mt-0.5 max-w-[14ch] text-[clamp(.75rem,3.1vw,.875rem)] leading-snug text-balance text-ink/70">{sub}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function MobileResults() {
  return (
    <section id="results" aria-labelledby="results-heading" className="scroll-mt-16 border-t border-sage-100 bg-gradient-to-b from-[#fcf5eb] to-white px-4 py-7 text-center [@media(max-height:680px)]:py-4">
      <div className="mx-auto max-w-md">
        <p className={eyebrow}>Results</p>
        <h2 id="results-heading" className="!text-[clamp(2rem,8vw,2.6rem)]">
          Light, <em className="text-gold-deep">returned.</em>
        </h2>
        <figure className="mt-4">
          <Image
            src={ASSETS.tanBeforeAfter}
            alt="Tan Eraser packaging with side-by-side before and after photos"
            width={1254}
            height={1254}
            sizes="(max-width: 480px) 92vw, 448px"
            className="mx-auto aspect-square h-auto w-full max-w-[48svh] rounded-2xl object-contain [@media(max-height:680px)]:max-w-[44svh]"
          />
          <figcaption className="mt-2 text-xs text-ink/65">Individual results may vary.</figcaption>
        </figure>
        <ul className="my-5 grid grid-cols-3 divide-x divide-sage-100 [@media(max-height:680px)]:my-3">
          {facts.map(({ icon: Icon, label }) => (
            <li key={label} className="flex flex-col items-center gap-2 text-[clamp(12px,3.3vw,14px)] font-medium">
              <Icon size={21} strokeWidth={1.5} aria-hidden className="text-gold-deep" />
              {label}
            </li>
          ))}
        </ul>
        <Link href="/product/tan-eraser" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-sage-800 px-6 text-sm font-medium">
          Explore Tan Eraser <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </section>
  )
}

export function MobileScience({ expanded = false }: { expanded?: boolean }) {
  const [active, setActive] = useState(ingredients[0])
  return (
    <section id="ingredients" aria-labelledby="science-heading" className="mx-auto max-w-lg scroll-mt-20 border-b border-sage-100 px-4 py-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className={eyebrow}>Clean science</p>
          <h2 id="science-heading" className="!text-[clamp(2rem,8vw,2.6rem)]">
            Six actives.<br /><em className="text-gold-deep">Zero</em> mystery.
          </h2>
        </div>
        <Molecule kind={active.id} className="w-[29%] shrink-0 [&_.bond]:[stroke-dashoffset:0]" />
      </div>
      {expanded && <p className="mt-4 text-sm text-ink/70">Every active below is printed on our packs. Select an ingredient to see what it is and where you’ll find it.</p>}
      <div role="group" aria-label="Select an ingredient" className="mt-5 grid grid-cols-2 gap-2">
        {ingredients.map(item => {
          const selected = item.id === active.id
          return (
            <button key={item.id} aria-pressed={selected} aria-controls="ingredient-detail"
              onClick={() => setActive(item)}
              className="flex min-h-11 items-center justify-between rounded-lg border border-sage-100 px-3 text-left text-sm font-medium aria-pressed:border-sage-800 aria-pressed:bg-sage-800 aria-pressed:text-white">
              {item.name}
              {selected && <Check size={16} aria-hidden />}
            </button>
          )
        })}
      </div>
      <div id="ingredient-detail" aria-live="polite" aria-atomic="true" className="mt-4 rounded-xl bg-[#fbf6ee] px-4 pt-4 pb-2">
        <h3 className="font-pcard text-base">{active.name}</h3>
          {expanded && <>
            <p className="mt-1 text-sm font-medium text-sage-600">{active.aka}</p>
            <p className="mt-2 text-sm">{active.benefit}</p>
          </>}
        <p className="mt-1 text-sm leading-relaxed text-ink/75">{active.detail}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4">
          {active.foundIn.map(name => (
            <Link key={name} href={productLinks[name]} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium">
              {name} <ArrowRight size={15} aria-hidden />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
