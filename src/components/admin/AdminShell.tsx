"use client"

import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowUpRight,
  ChevronsLeft,
  ChevronsRight,
  BadgeCheck,
  Gift,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  UserRound,
  Users,
  Warehouse,
  X,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Logo } from "@/components/Logo"
import { useAuth } from "@/context/AuthContext"
import { initials } from "@/components/admin/ui"
import { api } from "@/lib/client"
import { cn } from "@/lib/cn"

const SIDEBAR_KEY = "nd_admin_sidebar"
const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/inventory", label: "Inventory", icon: Warehouse },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/password-resets", label: "Password resets", icon: KeyRound },
  { href: "/admin/reviews", label: "Reviews", icon: BadgeCheck },
  { href: "/admin/offers", label: "Offers", icon: Gift },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/profile", label: "Profile", icon: UserRound },
]

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(SIDEBAR_KEY) === "1")
    } catch {
      /* private mode */
    }
    setReady(true)
  }, [])

  useEffect(() => {
    for (const link of links) router.prefetch(link.href)
    const id = window.setTimeout(() => {
      void Promise.allSettled([
        api("/api/admin/summary"),
        api("/api/admin/products"),
        api("/api/admin/inventory"),
        api("/api/admin/users"),
        api("/api/admin/password-resets"),
        api("/api/admin/coupons"),
        api("/api/admin/orders"),
        api("/api/admin/settings"),
      ])
    }, 120)
    return () => window.clearTimeout(id)
  }, [router])

  const signOut = async () => {
    await logout()
    router.push("/")
  }

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0")
      } catch {
        /* private mode */
      }
      return next
    })
  }

  const nav = (
    <nav
      className={cn(
        "flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:px-2.5",
        collapsed && "lg:px-2",
      )}
    >
      {links.map((link) => {
        const Icon = link.icon
        const active = isActive(pathname, link.href)
        return (
          <Link
            key={link.href}
            href={link.href}
            title={link.label}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center rounded-2xl py-2.5 text-[13px] transition",
              collapsed ? "lg:justify-center lg:px-0" : "gap-2.5 px-3 whitespace-nowrap",
              active ? "bg-sage-50 text-sage-800 ring-1 ring-sage-100" : "text-ink/65 hover:bg-sage-50/70 hover:text-ink",
            )}
          >
            <Icon size={16} className="shrink-0" />
            <span
              className={cn(
                "overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                collapsed ? "lg:max-w-0 lg:opacity-0" : "max-w-[11rem] opacity-100",
              )}
            >
              {link.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-svh min-w-0 max-w-full overflow-x-clip bg-[#fbf6ea] text-ink">
      <div className="lg:flex">
        <aside
          className={cn(
            "relative border-b border-sage-100 bg-ivory lg:sticky lg:top-0 lg:flex lg:h-svh lg:shrink-0 lg:flex-col lg:overflow-hidden lg:border-r lg:border-b-0",
            ready && "lg:transition-[width] lg:duration-300 lg:ease-[cubic-bezier(0.22,1,0.36,1)]",
            collapsed ? "lg:w-[4.75rem]" : "lg:w-[15rem]",
          )}
        >
          <div
            className={cn(
              "flex items-center justify-between gap-3 px-4 py-4",
              "lg:flex-col lg:items-stretch lg:gap-0 lg:px-3 lg:pt-5",
              collapsed && "lg:items-center",
            )}
          >
            <Logo
              className={cn(collapsed && "lg:mx-auto")}
              imgClassName={cn("h-10 md:h-11", collapsed && "lg:h-9")}
              markOnly={collapsed}
            />
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full bg-white ring-1 ring-sage-100 lg:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
            >
              {open ? <X size={16} /> : <Menu size={16} />}
            </button>
            <Link
              href="/"
              title="Back to shop"
              className={cn(
                "mt-4 hidden items-center rounded-2xl bg-sage-50 text-[12px] text-sage-800 ring-1 ring-sage-100 lg:flex",
                collapsed ? "justify-center px-0 py-2.5" : "justify-between px-3 py-2.5",
              )}
            >
              <span className={cn("inline-flex items-center", collapsed ? "gap-0" : "gap-2")}>
                <Store size={14} className="shrink-0" />
                <span className={cn("overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300", collapsed ? "max-w-0 opacity-0" : "max-w-[8rem] opacity-100")}>
                  Back to shop
                </span>
              </span>
              {!collapsed ? <ArrowUpRight size={14} /> : null}
            </Link>
          </div>

          <div className="hidden lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">{nav}</div>
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className={cn(
              "mb-2 hidden rounded-2xl py-2.5 text-[13px] text-ink/55 transition hover:bg-sage-50/70 hover:text-ink lg:flex",
              collapsed ? "mx-2 justify-center px-0" : "mx-2.5 items-center gap-2.5 px-3",
            )}
          >
            {collapsed ? <ChevronsRight size={16} className="shrink-0" /> : <ChevronsLeft size={16} className="shrink-0" />}
            <span className={cn("overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300", collapsed ? "max-w-0 opacity-0" : "max-w-[7rem] opacity-100")}>
              Collapse
            </span>
          </button>
          <AnimatePresence>
            {open ? (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden lg:hidden"
              >
                {nav}
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className={cn("mt-auto hidden border-t border-sage-100 py-4 lg:block", collapsed ? "px-2" : "px-3")}>
            <div className={cn("flex items-center gap-3", collapsed && "flex-col gap-2")}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage-800 text-[12px] font-medium text-white">
                {initials(user?.name || user?.email)}
              </span>
              <div className={cn("min-w-0", collapsed && "hidden")}>
                <p className="truncate text-[13px] font-medium">{user?.name || "Admin"}</p>
                <p className="truncate text-[11px] text-ink/45">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              title="Sign out"
              className={cn(
                "mt-3 inline-flex items-center gap-1.5 text-[12px] text-ink/50 hover:text-ink",
                collapsed && "w-full justify-center",
              )}
              onClick={() => void signOut()}
            >
              <LogOut size={13} />
              <span className={cn(collapsed && "sr-only")}>Sign out</span>
            </button>
          </div>
        </aside>
        <div className="min-w-0 flex-1 overflow-x-clip px-4 py-6 lg:px-5 lg:py-7 xl:px-7">
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] text-sage-800">
              <Store size={14} /> Back to shop
            </Link>
            <button type="button" className="text-[12px] text-ink/50" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
