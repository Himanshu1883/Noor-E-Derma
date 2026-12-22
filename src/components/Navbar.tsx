"use client"

import { AnimatePresence, motion } from "framer-motion"
import { ChevronDown, ShoppingBag, UserRound } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { AccountMenu } from "@/components/AccountMenu"
import { GoldButton } from "@/components/GoldButton"
import { Logo } from "@/components/Logo"
import { PhoneMenu } from "@/components/PhoneMenu"
import { useMediaQuery } from "@/hooks/useMedia"
import { useAuth } from "@/context/AuthContext"
import { useCart } from "@/context/CartContext"
import { useUI } from "@/context/UIContext"
import { useAnnouncementOffset } from "@/components/AnnouncementBar"
import { NAV_MORE, NAV_PRIMARY } from "@/data/site"
import { cn } from "@/lib/cn"

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function Navbar({ home = false }: { home?: boolean }) {
  const compact = useMediaQuery("(width < 64rem)")
  const { count } = useCart()
  const { cartOpen, setCartOpen, openAuth } = useUI()
  const { user } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const moreMenu = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  const pathname = usePathname()
  const onCheckout = pathname === "/checkout"
  const announceOffset = useAnnouncementOffset()
  useEffect(() => {
    if (onCheckout && cartOpen) setCartOpen(false)
  }, [onCheckout, cartOpen, setCartOpen])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    if (!more) return
    const outside = (event: Event) => {
      if (!moreMenu.current?.contains(event.target as Node)) setMore(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setMore(false)
      moreMenu.current?.querySelector("button")?.focus()
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
      document.removeEventListener("keydown", escape)
    }
  }, [more])

  return (
    <header className={home ? "home-header sticky top-0 z-50 border-b border-sage-100 bg-white" : "fixed inset-x-0 z-50 px-3 pt-3 md:px-6"} style={home ? undefined : { top: announceOffset }}>
      <div
        className={cn(
          "relative z-20 mx-auto flex w-full min-w-0 max-w-7xl items-center justify-between gap-2 overflow-hidden rounded-full px-3 py-2 transition-all duration-500 sm:gap-4 sm:overflow-visible md:px-6",
          home ? "!overflow-visible !rounded-none md:!px-8" : scrolled ? "bg-ivory ring-1 ring-sage-100 shadow-[0_12px_40px_-24px_rgb(var(--tint)/0.45)]" : "border border-transparent",
        )}
      >
        {home && <PhoneMenu key={pathname} />}
        <Logo className={home ? "max-lg:absolute max-lg:left-1/2 max-lg:-translate-x-1/2" : undefined} />
        <nav className="hidden items-center gap-0.5 lg:flex">
          {NAV_PRIMARY.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-full px-3.5 py-2 text-[14px] font-medium transition hover:bg-sage-50 hover:text-sage-800",
                isActive(pathname, link.href) ? "text-sage-800" : "text-ink/75",
              )}
            >
              {link.label}
            </Link>
          ))}
          <div ref={moreMenu} className="relative">
            <button
              type="button"
              onClick={() => setMore((v) => !v)}
              className="flex items-center gap-1 rounded-full px-3.5 py-2 text-[14px] font-medium text-ink/75 transition hover:bg-sage-50 hover:text-sage-800"
              aria-expanded={more}
            >
              More <ChevronDown size={14} className={cn("transition", more && "rotate-180")} />
            </button>
            <AnimatePresence>
              {more ? (
                <motion.div
                  initial={home ? false : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.13 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute top-[calc(100%+8px)] right-0 z-20 min-w-[200px] rounded-2xl bg-ivory p-2 ring-1 ring-sage-100 shadow-xl"
                >
                  {NAV_MORE.map((link) => (
                    <Link
                      onClick={() => setMore(false)}
                      key={link.href}
                      href={link.href}
                      className="block rounded-xl px-3 py-2 text-[13px] font-medium text-ink/75 hover:bg-sage-50 hover:text-sage-800"
                    >
                      {link.label}
                    </Link>
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <AccountMenu />
          ) : (
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-ink"
              aria-label="Sign in"
              onClick={() => openAuth("login")}
            >
              <UserRound size={18} />
            </button>
          )}
          <button
            type="button"
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-ink transition hover:bg-sage-50"
            onClick={() => {
              if (onCheckout) {
                const summary = document.querySelector<HTMLDetailsElement>("#order-summary")
                if (summary) {
                  summary.open = true
                  summary.querySelector("summary")?.focus({ preventScroll: true })
                  summary.scrollIntoView({ block: "start" })
                } else window.scrollTo(0, 0)
                return
              }
              setCartOpen(true)
            }}
            aria-label={onCheckout ? "View order summary" : "Open cart"}
          >
            <ShoppingBag size={18} />
            <AnimatePresence>
              {count > 0 ? (
                <motion.span
                  key={onCheckout ? "checkout" : count}
                  initial={home ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full gold-fill px-1 text-[10px] font-semibold text-white"
                >
                  {count}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </button>
          {!home && <span className="hidden sm:block">
            <GoldButton className="px-5 py-2.5" to="/shop">
              Shop Now
            </GoldButton>
          </span>}
          {!home && compact && <PhoneMenu key={pathname} />}
        </div>
      </div>
    </header>
  )
}
