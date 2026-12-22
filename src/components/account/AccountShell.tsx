"use client"

import { ArrowLeft, ChevronRight, CircleHelp, Heart, LayoutDashboard, LogOut, MapPin, ShieldCheck, ShoppingBag, UserRound } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, type ReactNode } from "react"
import { Logo } from "@/components/Logo"
import { RowsSkeleton } from "@/components/Skeleton"
import { useAuth } from "@/context/AuthContext"

const links = [
  { href: "/account", label: "Profile", icon: UserRound },
  { href: "/account/orders", label: "Orders", icon: ShoppingBag },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/security", label: "Security", icon: ShieldCheck },
  { href: "/account/help", label: "Help", icon: CircleHelp },
]

export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)
  const profile = pathname === "/account"
  const order = pathname.startsWith("/account/orders/")
  const back = order ? links[1] : profile ? { href: "/shop", label: "Shop" } : { href: "/account", label: "Account" }

  async function signOut() {
    setLeaving(true)
    await logout()
    router.replace("/")
  }

  const actions = (
    <>
      {user?.role === "admin" && (
        <Link href="/admin" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm hover:bg-sage-50">
          <LayoutDashboard size={17} /> Admin dashboard
        </Link>
      )}
      <button type="button" onClick={signOut} disabled={leaving}
        className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-ink/75 hover:bg-sage-50">
        <LogOut size={17} /> {leaving ? "Signing out…" : "Sign out"}
      </button>
    </>
  )

  return (
    <div className="min-h-dvh bg-[#fcfaf6] text-ink [overflow-wrap:anywhere]">
      <header className="sticky top-0 z-30 border-b border-sage-100 bg-white">
        <div className="mx-auto grid min-h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6 lg:min-h-20">
          <Link href={back.href} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start text-sm font-medium">
            <ArrowLeft size={17} /> {back.label}
          </Link>
          <Logo />
          {pathname === "/account/help" ? (
            <Link href="/shop" className="inline-flex min-h-11 items-center gap-1.5 justify-self-end text-sm"><ShoppingBag size={17} /> Shop</Link>
          ) : (
            <Link href="/account/help" className="inline-flex min-h-11 items-center gap-1.5 justify-self-end text-sm"><CircleHelp size={17} /> Help</Link>
          )}
        </div>
      </header>
      {loading || leaving ? (
        <div className="mx-auto max-w-5xl px-5 py-8"><RowsSkeleton label="Loading account" /></div>
      ) : !user ? (
        <main className="mx-auto max-w-md px-5 py-16 text-center">
          <h1 className="mb-5 text-3xl">Sign in to view your account</h1>
          <Link href={"/?auth=login&next=" + encodeURIComponent(pathname)} className="underline underline-offset-4">Sign in</Link>
        </main>
      ) : (
        <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
          <aside className="sticky top-24 hidden rounded-2xl border border-sage-100 bg-white p-3 lg:block">
            <nav aria-label="Account" className="space-y-1">
              {links.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || (order && href === "/account/orders")
                return (
                  <Link key={href} href={href} aria-current={active ? "page" : undefined}
                    className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-ivory aria-[current=page]:bg-sage-800 aria-[current=page]:text-white">
                    <Icon size={18} strokeWidth={1.7} />{label}
                    {active && <ChevronRight size={15} className="ml-auto" />}
                  </Link>
                )
              })}
            </nav>
            <div className="mt-3 border-t border-sage-100 pt-3">{actions}</div>
          </aside>
          <main className="min-w-0 space-y-4 sm:space-y-5">
            {children}
            {profile && <div className="border-t border-sage-100 pt-2 lg:hidden">{actions}</div>}
          </main>
        </div>
      )}
    </div>
  )
}
