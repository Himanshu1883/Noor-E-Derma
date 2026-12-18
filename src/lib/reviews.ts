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

export async function readReviews() {
  const collection = await reviewCollection()
  const saved = await collection.find().sort({ _id: -1 }).toArray()
  const tan = await Product.findOne({ slug: "tan-eraser" }).select("_id")
  if (!tan) return saved
  const defaults: MediaReview[] = [
    { _id: "tan-video", productId: String(tan._id), placement: "both", verified: true,
      src: "/assets/review-results.mp4", poster: "/assets/review-poster.webp", video: true },
  ]
  for (const review of reviews) {
    const src = review.beforeImage || review.image
    if (review.productId === "tan-eraser" && src) {
      defaults.push({ _id: review.id, productId: String(tan._id), placement: "both",
        verified: review.verified, src, second: review.afterImage, video: false })
    }
  }
  const byId = new Map(saved.map(item => [item._id, item]))
  const builtIns = new Set(defaults.map(item => item._id))
  return [...saved.filter(item => !builtIns.has(item._id)), ...defaults.map(item => byId.get(item._id) ?? item)]
}
