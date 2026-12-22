"use client"

import { ChevronDown, Mail, PackageSearch, Phone } from "lucide-react"
import Link from "next/link"
import { AccountCard, AccountTitle, SectionHeading, primary, secondary } from "@/components/account/ui"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { homeFaqs } from "@/data/faq"

export default function HelpPage() {
  const store = useStoreSettings()
  return (
    <>
      <AccountTitle title="Help & support" />
      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <AccountCard>
          <SectionHeading title="Get in touch" />
          {store.supportEmail && (
            <a href={"mailto:" + store.supportEmail} className="flex min-h-11 items-center gap-2.5 text-sm hover:underline">
              <Mail className="shrink-0 text-gold-deep" size={17} />{store.supportEmail}
            </a>
          )}
          {store.supportPhone && (
            <a href={"tel:" + store.supportPhone} className="flex min-h-11 items-center gap-2.5 text-sm hover:underline">
              <Phone className="shrink-0 text-gold-deep" size={17} />{store.supportPhone}
            </a>
          )}
          {store.hours && <p className="mt-1 text-[13px] text-ink/70">{store.hours}</p>}
          <div className="mt-5 grid gap-2">
            <Link href="/contact" className={primary}>Contact us</Link>
            <Link href="/track-order" className={secondary}><PackageSearch size={17} />Track an order</Link>
          </div>
        </AccountCard>
        <AccountCard>
          <SectionHeading title="Frequently asked questions" />
          <div className="divide-y divide-sage-100">
            {homeFaqs.map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
                  {q}<ChevronDown size={16} className="shrink-0 text-gold-deep group-open:rotate-180" />
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-ink/75">{a}</p>
              </details>
            ))}
          </div>
        </AccountCard>
      </div>
    </>
  )
}
