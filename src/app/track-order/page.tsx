import type { Metadata } from "next"
import { Suspense } from "react"
import { pageMeta } from "@/lib/seo"
import { TrackOrderPage } from "@/views/TrackOrderPage"

export const metadata: Metadata = pageMeta({
  title: "Track order",
  description: "Track a NOOR E DERMA order with your order ID and checkout phone number.",
  path: "/track-order",
})

export default function Page() {
  return (
    <Suspense>
      <TrackOrderPage />
    </Suspense>
  )
}
