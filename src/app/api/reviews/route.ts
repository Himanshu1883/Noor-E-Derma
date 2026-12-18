import { json, withHandler } from "@/lib/api"
import { readReviews } from "@/lib/reviews"
import { toStoreProduct } from "@/lib/catalog"
import { Product } from "@/models/Product"

export const GET = withHandler(async request => {
  const slug = new URL(request.url).searchParams.get("product")
  const reviews = (await readReviews()).filter(r => r.placement === "both" || r.placement === (slug ? "product" : "home"))
  const docs = await Product.find({ active: true, _id: { $in: reviews.map(r => r.productId) }, ...(slug ? { slug } : {}) })
  const products = docs.map(toStoreProduct)
  return json({ products, reviews: reviews.filter(r => products.some(p => p._id === r.productId)) })
})
