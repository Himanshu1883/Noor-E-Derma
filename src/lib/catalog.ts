import { ASSETS } from "@/data/config"
import { productDemos } from "@/data/productDemos"
import type { Product as StoreProduct } from "@/data/products"
import { getCatalog } from "@/data/products"
import { connectDb, dbReady } from "@/lib/db"
import { Product, type ProductDoc } from "@/models/Product"

const TAN_RESULTS = {
  src: ASSETS.tanBeforeAfter,
  alt: "Tan Eraser before and after — visible results for brighter, even-toned skin",
  contain: true as const,
}

function withProductMedia<T extends Pick<StoreProduct, "slug" | "images">>(product: T): T {
  const { slug } = product
  if (slug !== "tan-eraser" && slug !== "daily-detox-face-wash") return product
  const demo = productDemos[slug]
  // The original unboxing shows the full kit. Keep it off the standalone product.
  const images = product.images.filter(image =>
    image.src !== demo.src && !(slug === "tan-eraser" && image.src === ASSETS.videoTan),
  )
  let insertAt = 1
  if (slug === "tan-eraser") {
    const results = images.findIndex(({ src }) => src === TAN_RESULTS.src || src.replaceAll("%20", " ").includes("Before and After Glow"))
    if (results < 0) images.splice(1, 0, TAN_RESULTS)
    insertAt = results < 0 ? 2 : results + 1
  }
  images.splice(insertAt, 0, demo)
  return { ...product, images }
}

export function availableStock(doc: Pick<ProductDoc, "stock" | "reserved">) {
  return Math.max(0, (doc.stock ?? 0) - (doc.reserved ?? 0))
}

function mapStoreProduct(doc: ProductDoc): StoreProduct & { stock: number; sku: string; lowStock: boolean } {
  return {
    id: doc.slug,
    slug: doc.slug,
    _id: String(doc._id),
    sku: doc.sku,
    categorySlugs: doc.categorySlugs ?? [],
    name: doc.name,
    displayName: doc.displayName || doc.name,
    tagline: doc.tagline,
    description: doc.description,
    price: doc.price,
    offer: doc.offer ? { buy: doc.offer.buy, free: doc.offer.free } : null,
    compareAt: doc.compareAt || undefined,
    netWeight: doc.netWeight || undefined,
    rating: doc.rating ?? 0,
    reviewCount: doc.reviewCount ?? 0,
    images: (doc.images ?? []).map((img) => ({
      src:
        img.type === "video" && (img.src.includes("tan_eraser") || img.src.includes("6b042224b3a1f66fedeb5e6c"))
          ? ASSETS.videoTan
          : img.src,
      alt: img.alt ?? "",
      position: img.position && img.position !== "front" ? img.position : undefined,
      scale: img.scale ?? undefined,
      type: img.type === "video" ? "video" : "image",
      poster: img.poster ?? undefined,
    })),
    benefits: (doc.benefits ?? []).map((b) => ({
      label: b.label ?? "",
      detail: b.detail ?? "",
      icon: (b.icon as StoreProduct["benefits"][number]["icon"]) || "sparkles",
    })),
    actives: (doc.actives ?? []).map((a) => ({ name: a.name ?? "", note: a.note ?? "", percent: a.percent ?? undefined })),
    howToUse: (doc.howToUse ?? []).map((s) => ({ step: s.step ?? 0, title: s.title ?? "", body: s.body ?? "" })),
    faqs: (doc.faqs ?? []).map((f) => ({ q: f.q ?? "", a: f.a ?? "" })),
    badges: doc.badges ?? [],
    hasDetailPage: doc.hasDetailPage !== false,
    kitIncludes: doc.kitIncludes?.length ? doc.kitIncludes : undefined,
    isBundle: doc.isBundle || undefined,
    bundleOf: doc.bundleOf?.length ? doc.bundleOf : undefined,
    ctaLabel: doc.ctaLabel || undefined,
    cardLine: doc.cardLine || undefined,
    customFields: (doc.customFields ?? [])
      .filter((f) => f.label && f.value)
      .map((f) => ({ label: f.label ?? "", value: f.value ?? "" })),
    stock: availableStock(doc),
    lowStock: availableStock(doc) <= (doc.lowStockThreshold ?? 8),
  }
}

export function toStoreProduct(doc: ProductDoc): StoreProduct & { stock: number; sku: string; lowStock: boolean } {
  return withProductMedia(mapStoreProduct(doc))
}

export async function listLiveProducts() {
  if (!dbReady()) return getCatalog().map((p) => ({ ...p, stock: 50, sku: p.id.toUpperCase(), lowStock: false }))
  await connectDb()
  const docs = await Product.find({ active: true }).sort({ createdAt: 1 })
  if (!docs.length) return getCatalog().map((p) => ({ ...p, stock: 50, sku: p.id.toUpperCase(), lowStock: false }))
  return docs.map(toStoreProduct)
}

export async function findLiveProduct(slug: string) {
  const all = await listLiveProducts()
  return all.find((p) => p.slug === slug)
}
