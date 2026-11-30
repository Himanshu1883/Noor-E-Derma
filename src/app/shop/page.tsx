import type { Metadata } from "next"
import { pageMeta } from "@/lib/seo"
import { ShopPage } from "@/views/ShopPage"

export const metadata: Metadata = pageMeta({
  title: "Shop all",
  description:
    "Shop NOOR E DERMA Tan Eraser, Daily Detox Face Wash, the Tan Eraser Kit, and the Glow Duo. Face & body tan care, ships across India.",
  path: "/shop",
  keywords: ["shop tan eraser", "buy de tan cream", "Daily Detox Face Wash", "Glow Duo", "NOOR E DERMA shop"],
})

export default function Page() {
  return <ShopPage />
}
