import { json, withHandler } from "@/lib/api"
import { readReviews } from "@/lib/reviews"
import { toStoreProduct } from "@/lib/catalog"
import { Product } from "@/models/Product"
import { productDemos } from "@/data/productDemos"

export const GET = withHandler(async request => {
  const params = new URL(request.url).searchParams
  const slug = params.get("product")
  const reviews = (await readReviews()).filter(r => r.placement === "both" || r.placement === (slug ? "product" : "home"))
  const docs = await Product.find({ active: true, _id: { $in: reviews.map(r => r.productId) }, ...(slug ? { slug } : {}) })
  const products = docs.map(toStoreProduct)
  const feed = { products, reviews: reviews.filter(r => products.some(p => p._id === r.productId)) }
  if (!slug || params.get("demos") !== "1") return json(feed)

  // Keep related gallery clips separate from reviews of the requested product.
  const demos = await Product.find({ active: true, slug: { $in: [slug, ...Object.keys(productDemos)] } })
  return json({ ...feed, demos: demos.map(toStoreProduct) })
})
