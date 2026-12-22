import { ChevronDown } from "lucide-react"
import { getDetailProduct, type Product } from "@/data/products"
import { productFaqs } from "@/data/faq"
import { Ingredients } from "@/sections/Ingredients"

function stepsFor(product: Product) {
  const defaults = getDetailProduct(product.slug)?.howToUse ?? []
  if (!product.howToUse.length) return defaults
  // Only expand the original pack summaries. Keep any admin-written instructions intact.
  return product.howToUse.map(step => {
    const original = defaults.find(item => item.title === step.title && item.body === step.body)
    return original?.detail ? original : step
  })
}

export function ProductGuideLinks({ product }: { product: Product }) {
  return (
    <nav aria-label="Product guide" className="mt-5 flex items-center justify-evenly gap-1 border-y border-sage-100 text-[13px] font-medium sm:text-sm">
      {!!product.actives.length && <a href="#ingredients" className="flex min-h-11 items-center gap-1 hover:underline">
        Ingredients <ChevronDown size={14} aria-hidden />
      </a>}
      {!!(product.howToUse.length || getDetailProduct(product.slug)?.howToUse.length) && <a href="#how-to-use" className="flex min-h-11 items-center gap-1 hover:underline">
        How to use <ChevronDown size={14} aria-hidden />
      </a>}
      <a href="#faq" className="flex min-h-11 items-center gap-1 hover:underline">
        FAQs <ChevronDown size={14} aria-hidden />
      </a>
    </nav>
  )
}

export function ProductGuide({ product }: { product: Product }) {
  const steps = stepsFor(product)
  const frequency = productFaqs(product.slug, product.faqs).find(({ q }) => /how often/i.test(q))
  return (
    <>
      <Ingredients actives={product.actives} />
      {!!steps.length && (
        <section id="how-to-use" aria-labelledby="routine-heading" className="scroll-mt-20 bg-[#fbf6ee] px-4 py-7 md:scroll-mt-28 md:px-8 md:py-16">
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[2fr_3fr] md:gap-12">
            <div>
              <p className="mb-2 text-[11px] font-semibold tracking-[.16em] text-gold-deep uppercase">{product.name}</p>
              <h2 id="routine-heading" className="text-5xl">How to <em className="text-gold-deep">use</em></h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
                {frequency?.a ?? "Patch test first and follow the directions on your pack."}
              </p>
            </div>
            <ol>
              {steps.map((step, i) => (
                <li key={i} className="relative flex gap-4 pb-4 last:pb-0 md:pb-5">
                  {i + 1 < steps.length && <span aria-hidden className="absolute left-[17px] top-9 bottom-0 border-l border-sage-200" />}
                  <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full border border-sage-200 bg-white font-display text-xl text-gold-deep">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="pt-1">
                    <h3 className="font-pcard text-base font-semibold">{step.title}</h3>
                    {(step.detail || step.body) && <p className="mt-1 text-[15px] leading-relaxed text-ink/80">{step.detail || step.body}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </>
  )
}

export function ProductFaq({ product }: { product: Product }) {
  const questions = productFaqs(product.slug, product.faqs)
  return (
    <section id="faq" aria-labelledby="faq-heading" className="mx-auto max-w-3xl scroll-mt-20 px-4 pt-7 md:scroll-mt-28 md:px-8 md:pt-16">
      <h2 id="faq-heading" className="mb-4 text-5xl md:mb-8 md:text-center">Frequently asked <em className="text-gold-deep">questions</em></h2>
      {questions.map(({ q, a }, i) => (
        <details key={i} className="group border-b border-sage-100">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-4 font-medium [&::-webkit-details-marker]:hidden">
            {q}<ChevronDown size={18} aria-hidden className="shrink-0 text-gold-deep group-open:rotate-180" />
          </summary>
          <p className="pb-5 text-[15px] leading-relaxed text-ink/75">{a}</p>
        </details>
      ))}
    </section>
  )
}
