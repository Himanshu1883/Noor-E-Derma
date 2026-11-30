import type { Metadata } from "next"
import { Accordion } from "@/components/Accordion"
import { GoldButton } from "@/components/GoldButton"
import { PageHeader } from "@/components/page/PageHeader"
import { JsonLd } from "@/components/seo/JsonLd"
import { homeFaqs } from "@/data/faq"
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo"

export const metadata: Metadata = pageMeta({
  title: "FAQ",
  description: "How to use NOOR E DERMA Tan Eraser and Daily Detox, how often, patch tests, shipping, and returns.",
  path: "/faq",
})

export default function Page() {
  return (
    <main className="dewy min-w-0 max-w-full overflow-x-clip pt-28 pb-24">
      <JsonLd
        data={[
          faqLd(homeFaqs),
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "FAQ", path: "/faq" },
          ]),
        ]}
      />
      <PageHeader
        crumbs={[{ label: "Home", href: "/" }, { label: "FAQ" }]}
        eyebrow="Good to know"
        title="Questions,"
        accent="answered"
        lede="Short answers for the ritual, the pack, and the parcel. Policies have their own pages when you need the fine print."
      />
      <div className="mx-auto mt-12 max-w-3xl px-5 md:px-8">
        <Accordion items={homeFaqs} />
        <div className="mt-10 flex flex-wrap gap-3">
          <GoldButton to="/contact" variant="outline">
            Still stuck? Contact us
          </GoldButton>
          <GoldButton to="/how-to-use">How to use</GoldButton>
        </div>
      </div>
    </main>
  )
}
