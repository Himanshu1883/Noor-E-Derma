"use client"

import { BrandIntro } from "@/sections/BrandIntro"
import { CtaBanner } from "@/sections/CtaBanner"
import { KitBanner } from "@/sections/KitBanner"
import { FeaturedProducts } from "@/sections/FeaturedProducts"
import { Hero } from "@/sections/Hero"
import { Ingredients } from "@/sections/Ingredients"
import { ProductShowcase } from "@/sections/ProductShowcase"
import { Results } from "@/sections/Results"
import { useStoreMedia } from "@/hooks/useStoreMedia"
import { Reviews } from "@/sections/Reviews"
import { WhoItsFor } from "@/sections/WhoItsFor"

export default function DesktopHomePage() {
  const media = useStoreMedia()
  return (
    <main className="min-w-0 max-w-full overflow-x-clip">
      <Hero />
      <BrandIntro />
      <ProductShowcase />
      <FeaturedProducts />
      <Reviews items={media?.videos} videos />
      <Ingredients />
      <Results />
      <WhoItsFor />
      <Reviews items={media?.results} />
      <KitBanner />
      <CtaBanner />
    </main>
  )
}
