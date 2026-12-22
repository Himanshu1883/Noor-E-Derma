"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"
import { AnnouncementBar } from "@/components/AnnouncementBar"
import { AuthModal } from "@/components/auth/AuthModal"
import { CartDrawer } from "@/components/CartDrawer"
import { Footer } from "@/components/Footer"
import { GrainOverlay } from "@/components/GrainOverlay"
import { MaintenanceScreen } from "@/components/MaintenanceScreen"
import { Navbar } from "@/components/Navbar"
import { QuickViewDrawer } from "@/components/QuickViewDrawer"
import { ScrollProgress } from "@/components/ScrollProgress"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { useTheme } from "@/context/ThemeContext"
import { useUI } from "@/context/UIContext"
import { usePhoneViewport } from "@/hooks/useMedia"
import { getLenis, scrollToHash, useLenis } from "@/hooks/useLenis"
import { registerGsap, ScrollTrigger } from "@/lib/gsap"

const BARE = new Set(["/forgot-password", "/reset-password", "/verify-email"])

export function AppShell({ children }: { children: React.ReactNode }) {
  const { loading, setLoading } = useUI()
  const pathname = usePathname()
  const phone = usePhoneViewport()
  const inner = /^\/(?:checkout|shop|product|ingredients|how-to-use|about|blog|contact|faq|policies|track-order)(?:\/|$)/.test(pathname)
  const mobileStore = (pathname === "/" || inner) && phone !== false
  const { theme } = useTheme()
  const { maintenanceMode } = useStoreSettings()
  const invoicePreview = /^\/orders\/[^/]+\/invoice\/?$/.test(pathname)
  const bare = pathname.startsWith("/admin") || pathname.startsWith("/account") || invoicePreview || BARE.has(pathname)
  useLenis(!mobileStore && !loading && !bare, theme === "a" ? 1.7 : 1.15)

  useEffect(() => {
    setLoading(false)
  }, [setLoading])

  useEffect(() => {
    if (bare || mobileStore) return
    registerGsap()
    getLenis()?.scrollTo(0, { immediate: true })
    window.scrollTo(0, 0)
    document.documentElement.style.overflow = ""
    document.body.style.overflow = ""
    document.body.style.height = ""
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 200)
    return () => {
      window.clearTimeout(id)
      ScrollTrigger.getAll().forEach((t) => t.kill())
    }
  }, [pathname, bare, mobileStore])

  useEffect(() => {
    if (loading || bare || mobileStore) return
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 250)
    return () => window.clearTimeout(id)
  }, [loading, bare, mobileStore])

  useEffect(() => {
    if (loading || bare) return
    const hash = window.location.hash
    if (!hash) return
    if (mobileStore) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
      return
    }
    const id = window.setTimeout(() => scrollToHash(hash), 500)
    return () => window.clearTimeout(id)
  }, [pathname, loading, bare, mobileStore])

  if (bare) return <>{children}</>

  if (maintenanceMode) {
    return (
      <>
        <AuthModal />
        <MaintenanceScreen />
      </>
    )
  }

  return (
    <>
      {!mobileStore && (
        <>
          <GrainOverlay />
          <ScrollProgress />
        </>
      )}
      <AnnouncementBar inline={mobileStore} />
      <Navbar home={mobileStore} />
      <AuthModal />
      <CartDrawer />
      <QuickViewDrawer />
      <div className={mobileStore && inner ? "mobile-inner min-w-0 max-w-full overflow-x-clip bg-white" : "min-w-0 max-w-full overflow-x-clip"}>
        {children}
        <Footer compact={mobileStore} />
      </div>
    </>
  )
}
