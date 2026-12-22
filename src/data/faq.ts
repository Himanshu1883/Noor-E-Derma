import { getDetailProduct, type FaqItem } from "@/data/products"

const frequency = {
  q: "How often?",
  a: "Daily Detox is designed as a daily face wash. Use Tan Eraser when skin looks sun-tanned or dull. Always follow on-pack directions and patch test first.",
}

const skinTypes = {
  q: "All skin types?",
  a: "The ritual is created for men and women, face and body. If you have sensitive or reactive skin, patch test on a small area first.",
}

const patchTest = {
  q: "Patch test?",
  a: "Yes. Apply a small amount to the inner arm, wait, and proceed only if the skin stays comfortable. Discontinue if irritation appears.",
}

const delivery = {
  q: "Shipping & returns?",
  a: "See Shipping and Refunds under Policies. We dispatch in 2–4 business days and replace wrong or damaged parcels. Opened skincare is not returned for hygiene reasons.",
}

export const homeFaqs = [
  {
    q: "How to use?",
    a: "Cleanse with Daily Detox Face Wash. For sun-tanned or dull-looking skin, apply Tan Eraser, leave on for 20 minutes, then rinse. Follow with moisturiser and daytime sunscreen.",
  },
  frequency,
  skinTypes,
  {
    q: "Can men use it?",
    a: "Yes. Tan Eraser is marked Face & Body | Men & Women on the pack.",
  },
  patchTest,
  delivery,
]

export function productFaqs(slug: string, live?: FaqItem[]): FaqItem[] {
  const questions = live?.length ? live : getDetailProduct(slug)?.faqs ?? []
  const extra: FaqItem[] = []
  if ((slug === "glow-duo" || slug === "tan-eraser-kit") && !questions.some(({ q }) => /how often/i.test(q))) {
    extra.push({ q: "How often should I use it?", a: slug === "glow-duo" ? frequency.a : "Use Tan Eraser as needed when skin looks sun-tanned or dull. Patch test first and follow the directions on your pack." })
  }
  if (slug === "tan-eraser" || slug === "tan-eraser-kit" || slug === "glow-duo") {
    extra.push({ q: "Is it suitable for all skin types?", a: skinTypes.a })
  }
  extra.push(
    { q: "Should I patch test first?", a: patchTest.a },
    { q: "What are the shipping and return policies?", a: delivery.a },
  )
  const existing = new Set(questions.map(({ q }) => q.trim().toLowerCase()))
  return [...questions, ...extra.filter(({ q }) => !existing.has(q.toLowerCase()))]
}
