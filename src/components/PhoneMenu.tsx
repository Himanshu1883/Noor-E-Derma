"use client"

import { ArrowRight, ChevronRight, Headphones, Menu, PackageSearch, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Logo } from "@/components/Logo"
import { ASSETS } from "@/data/config"
import { useDrawer } from "@/hooks/useDrawer"

const shop = [
  { label: "Tan Eraser", href: "/product/tan-eraser", image: ASSETS.cardTan },
  { label: "Face Wash", href: "/product/daily-detox-face-wash", image: ASSETS.cardDetox },
  { label: "Ritual Kit", href: "/product/tan-eraser-kit", image: ASSETS.kitTan },
  { label: "Combos", href: "/shop/combos", image: ASSETS.hero1 },
]

const explore = [
  { label: "How to use", href: "/how-to-use" },
  { label: "Ingredients", href: "/ingredients" },
  { label: "Journal", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "FAQ", href: "/faq" },
  { label: "Home", href: "/" },
]

export function PhoneMenu() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const dialog = useDrawer(open)
  const close = () => setOpen(false)
  const current = (href: string) => pathname === href ? "page" : undefined

  return (
    <>
      <button type="button" className="grid size-11 place-items-center" aria-label="Open menu"
        aria-haspopup="dialog" aria-controls="phone-menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu size={22} />
      </button>
      <dialog id="phone-menu" ref={dialog} aria-label="Main menu" data-lenis-prevent
        onCancel={close}
        onClick={event => {
          if (event.target === event.currentTarget || (event.target as Element).closest("a")) close()
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-clip bg-transparent text-ink backdrop:bg-ink/40">
        <div className="flex h-full w-[min(90vw,380px)] flex-col bg-white pt-[env(safe-area-inset-top)] shadow-xl">
          <div className="relative flex min-h-16 shrink-0 items-center justify-center border-b border-sage-100">
            <button type="button" aria-label="Close menu" onClick={close}
              className="absolute left-3 grid size-11 place-items-center rounded-full hover:bg-ivory">
              <X size={22} />
            </button>
            <Logo />
          </div>
          <nav data-scroll-area aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 [@media(max-height:640px)]:py-2">
            <Link href="/shop" aria-current={current("/shop")} className="mb-2 flex min-h-12 items-center justify-between rounded-lg bg-sage-800 px-4 text-[15px] font-medium text-white">
              Shop All <ArrowRight size={18} />
            </Link>
            <div className="divide-y divide-sage-100">
              {shop.map(({ label, href, image }) => (
                <Link key={href} href={href} aria-current={current(href)}
                  className="flex min-h-[60px] items-center gap-3 px-1 text-[15px] font-medium aria-current:bg-ivory aria-current:text-gold-deep [@media(max-height:640px)]:min-h-12">
                  <img src={image} alt="" decoding="async" className="size-11 rounded-lg bg-ivory object-contain [@media(max-height:640px)]:size-9" />
                  {label}
                  <ChevronRight size={17} className="ml-auto text-ink/50" />
                </Link>
              ))}
            </div>
            <p className="mt-3 border-t border-sage-100 px-1 pt-4 pb-1 text-[11px] font-semibold tracking-[.18em] text-gold-deep uppercase [@media(max-height:640px)]:mt-1 [@media(max-height:640px)]:pt-2">Explore</p>
            <div className="grid grid-cols-2 gap-x-3">
              {explore.map(({ label, href }) => (
                <Link key={href} href={href} aria-current={current(href)}
                  className="flex min-h-11 items-center px-1 text-sm font-medium aria-current:text-gold-deep aria-current:underline">
                  {label}
                </Link>
              ))}
            </div>
          </nav>
          <nav aria-label="Customer care" className="grid shrink-0 grid-cols-2 divide-x divide-sage-100 border-t border-sage-100 bg-ivory pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] text-sm font-medium">
            <Link href="/track-order" className="flex min-h-11 items-center justify-center gap-2"><PackageSearch size={18} /> Track order</Link>
            <Link href="/contact" className="flex min-h-11 items-center justify-center gap-2"><Headphones size={18} /> Contact</Link>
          </nav>
        </div>
      </dialog>
    </>
  )
}
