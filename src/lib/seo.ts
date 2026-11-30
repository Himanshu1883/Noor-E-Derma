import type { Metadata } from "next"
import { BRAND } from "@/data/config"
import type { Product } from "@/data/products"

/** Canonical production origin — sitemap, robots, OG, and canonicals use www. */
export const SITE_ORIGIN = "https://www.noorederma.com"
/** Apex host. Redirects to www in production so Google indexes one domain. */
export const SITE_APEX = "https://noorederma.com"
export const SITE_NAME = BRAND.name
export const SITE_TAGLINE = BRAND.tagline
export const SITE_EMAIL = "hello@noorederma.com"
export const SITE_DESCRIPTION =
  "NOOR E DERMA — Skin That Glows • Confidence That Shows. Shop Tan Eraser with glutathione + kojic acid, Daily Detox Face Wash, and the Glow Duo. Face & body, men & women. Ships across India."
export const DEFAULT_OG_IMAGE = "/assets/tan-eraser-kit.jpg"
export const SITE_LOGO = "/assets/logo-nd.png"
export const HOME_TITLE = `${SITE_NAME} — ${SITE_TAGLINE}`

export const SITE_KEYWORDS = [
  "Noor E Derma",
  "Tan Eraser",
  "de tan cream",
  "tan removal cream India",
  "glutathione kojic acid",
  "Daily Detox Face Wash",
  "niacinamide face wash",
  "Glow Duo",
  "face and body tan care",
  "skincare for men and women",
]

const indexRobots: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
}

export const noIndexRobots: Metadata["robots"] = {
  index: false,
  follow: false,
  nocache: true,
  googleBot: {
    index: false,
    follow: false,
    noimageindex: true,
  },
}

export function absUrl(path = "/"): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  const normalized = path.startsWith("/") ? path : `/${path}`
  if (normalized === "/") return SITE_ORIGIN
  return `${SITE_ORIGIN}${normalized}`
}

export function toAbsoluteImage(src?: string | null): string {
  if (!src) return absUrl(DEFAULT_OG_IMAGE)
  if (src.startsWith("http://") || src.startsWith("https://")) return src
  return absUrl(src)
}

function brandedTitle(title: string) {
  return title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`
}

export type PageMetaInput = {
  title: string
  description: string
  path: string
  image?: string
  noIndex?: boolean
  type?: "website" | "article"
  keywords?: string[]
  publishedTime?: string
  modifiedTime?: string
  /** Skip the "%s — NOOR E DERMA" template (home page). */
  absoluteTitle?: boolean
}

export function pageMeta({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  noIndex = false,
  type = "website",
  keywords,
  publishedTime,
  modifiedTime,
  absoluteTitle = false,
}: PageMetaInput): Metadata {
  const url = absUrl(path)
  const ogImage = toAbsoluteImage(image)
  const ogTitle = brandedTitle(title)

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    keywords,
    alternates: noIndex
      ? undefined
      : {
          canonical: url,
          languages: {
            "en-IN": url,
            "x-default": url,
          },
        },
    robots: noIndex ? noIndexRobots : indexRobots,
    openGraph: {
      type,
      locale: "en_IN",
      url,
      siteName: SITE_NAME,
      title: ogTitle,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: ogTitle }],
      ...(type === "article" && publishedTime ? { publishedTime, modifiedTime: modifiedTime ?? publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [ogImage],
    },
  }
}

export function privatePageMeta(title: string): Metadata {
  return {
    title,
    robots: noIndexRobots,
    referrer: "no-referrer",
  }
}

export function firstProductImage(product?: Pick<Product, "images"> | { images?: { src?: string; type?: string }[] } | null) {
  const still = product?.images?.find((img) => img.type !== "video" && img.src)
  return still?.src ?? DEFAULT_OG_IMAGE
}

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    legalName: SITE_NAME,
    url: SITE_ORIGIN,
    logo: {
      "@type": "ImageObject",
      url: absUrl(SITE_LOGO),
    },
    image: absUrl(DEFAULT_OG_IMAGE),
    email: SITE_EMAIL,
    description: SITE_DESCRIPTION,
    slogan: SITE_TAGLINE,
    areaServed: { "@type": "Country", name: "India" },
    brand: { "@type": "Brand", name: SITE_NAME },
    sameAs: [SITE_APEX],
  }
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_ORIGIN,
    description: SITE_DESCRIPTION,
    inLanguage: "en-IN",
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_ORIGIN },
  }
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absUrl(item.path),
    })),
  }
}

export function productLd(product: {
  name: string
  slug: string
  description?: string
  sku?: string
  price: number
  images?: { src?: string; type?: string; alt?: string }[]
  rating?: number
  reviewCount?: number
  stock?: number
}) {
  const images = (product.images ?? [])
    .filter((img) => img.src && img.type !== "video")
    .map((img) => toAbsoluteImage(img.src))
  const imageList = images.length ? images : [absUrl(DEFAULT_OG_IMAGE)]
  const inStock = product.stock === undefined ? true : product.stock > 0

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || SITE_DESCRIPTION,
    sku: product.sku || product.slug,
    url: absUrl(`/product/${product.slug}`),
    image: imageList,
    brand: { "@type": "Brand", name: SITE_NAME },
    manufacturer: { "@type": "Organization", name: SITE_NAME, url: SITE_ORIGIN },
    offers: {
      "@type": "Offer",
      url: absUrl(`/product/${product.slug}`),
      priceCurrency: "INR",
      price: product.price,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: SITE_NAME },
    },
    ...(product.rating && product.reviewCount
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  }
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  }
}

export function articleLd(post: { title: string; excerpt: string; slug: string; date: string; category: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    url: absUrl(`/blog/${post.slug}`),
    datePublished: toIsoDate(post.date),
    dateModified: toIsoDate(post.date),
    author: { "@type": "Organization", name: SITE_NAME, url: SITE_ORIGIN },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: absUrl(SITE_LOGO) },
    },
    image: absUrl(DEFAULT_OG_IMAGE),
    articleSection: post.category,
    inLanguage: "en-IN",
    mainEntityOfPage: absUrl(`/blog/${post.slug}`),
  }
}

export function toIsoDate(display: string): string {
  const parsed = Date.parse(display)
  if (!Number.isNaN(parsed)) return new Date(parsed).toISOString()
  return new Date().toISOString()
}
