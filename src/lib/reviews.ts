import { productDemos } from "@/data/productDemos"
import { reviews } from "@/data/reviews"
import { connectDb } from "@/lib/db"
import { Product } from "@/models/Product"

export type MediaReview = {
  _id: string
  productId: string
  placement: "home" | "product" | "both" | "hidden"
  verified: boolean
  src: string
  second?: string
  poster?: string
  video: boolean
}

export async function reviewCollection() {
  return (await connectDb()).connection.collection<MediaReview>("mediaReviews")
}

async function allReviews() {
  const collection = await reviewCollection()
  const saved = await collection.find().sort({ _id: -1 }).toArray()
  const products = await Product.find({ slug: { $in: Object.keys(productDemos) } }).select("_id slug")
  const defaults: MediaReview[] = []
  // Each demo already appears in its product gallery. Only add it to the home carousel here.
  for (const [slug, demo] of Object.entries(productDemos)) {
    const product = products.find(item => item.slug === slug)
    if (!product) continue
    defaults.push({ _id: slug + "-demo", productId: String(product._id), placement: "home",
      verified: false, src: demo.src, poster: demo.poster, video: true })
  }
  const tan = products.find(item => item.slug === "tan-eraser")
  if (tan) defaults.push({ _id: "tan-video", productId: String(tan._id), placement: "both", verified: true,
    src: "/assets/review-results.mp4", poster: "/assets/review-poster.webp", video: true })
  for (const review of reviews) {
    const src = review.beforeImage || review.image
    if (tan && review.productId === "tan-eraser" && src) {
      defaults.push({ _id: review.id, productId: String(tan._id), placement: "both",
        verified: review.verified, src, second: review.afterImage, video: false })
    }
  }
  const byId = new Map(saved.map(item => [item._id, item]))
  const builtIns = new Set(defaults.map(item => item._id))
  return [...saved.filter(item => !builtIns.has(item._id)), ...defaults.map(item => byId.get(item._id) ?? item)]
}

export async function reviewLayout() {
  return (await connectDb()).connection.collection<{ _id: string; order?: string[]; deleted?: string[] }>("reviewLayouts")
}

export async function readReviews() {
  const [items, layout] = await Promise.all([
    allReviews(),
    reviewLayout().then(collection => collection.findOne({ _id: "store" })),
  ])
  const deleted = new Set(layout?.deleted)
  const rank = new Map(layout?.order?.map((id, index) => [id, index]))
  return items.filter(item => !deleted.has(item._id))
    .sort((a, b) => (rank.get(a._id) ?? Infinity) - (rank.get(b._id) ?? Infinity))
}
