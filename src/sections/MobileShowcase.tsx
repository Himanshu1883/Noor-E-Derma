"use client"

import { ArrowRight, Clock3, Sun, UsersRound } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { brandIntro } from "@/data/brandIntro"
import { ASSETS } from "@/data/config"

const facts = [
  { icon: Clock3, label: "20 minutes" },
  { icon: Sun, label: "Face & body" },
  { icon: UsersRound, label: "Men & women" },
]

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
