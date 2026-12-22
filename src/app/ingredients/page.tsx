import type { Metadata } from "next"
import { PageHeader } from "@/components/page/PageHeader"
import { pageMeta } from "@/lib/seo"
import { Ingredients } from "@/sections/Ingredients"

export const metadata: Metadata = pageMeta({
  title: "Ingredients",
  description:
    "Niacinamide, BHA, glutathione, kojic acid, vitamin E, and aloe vera — named actives as printed on NOOR E DERMA packs.",
  path: "/ingredients",
  keywords: ["glutathione kojic acid", "niacinamide BHA face wash", "tan eraser ingredients"],
})

export default function Page() {
  return (
    <main className="dewy min-w-0 max-w-full overflow-x-clip pt-28 pb-8">
      <PageHeader
        crumbs={[{ label: "Home", href: "/" }, { label: "Ingredients" }]}
        eyebrow="Clean science"
        title="What is"
        accent="inside"
        lede="Named actives from the packs. Decorative molecules are illustrative, not exact chemistry."
      />
      <Ingredients expanded />
    </main>
  )
}
