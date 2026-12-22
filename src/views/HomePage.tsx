"use client"

import { PageSkeleton } from "@/components/Skeleton"
import dynamic from "next/dynamic"
import { usePhoneViewport } from "@/hooks/useMedia"
import { MobileHomePage } from "@/views/MobileHomePage"

const DesktopHomePage = dynamic(() => import("@/views/DesktopHomePage"), { loading: PageSkeleton })

export function HomePage() {
  const phone = usePhoneViewport()
  // Mount only one layout so desktop scroll triggers never run on phones.
  if (phone === false) return <DesktopHomePage />
  return (
    <>
      {phone === null && <div className="hidden md:block"><PageSkeleton /></div>}
      <MobileHomePage ready={phone === true} />
    </>
  )
}
