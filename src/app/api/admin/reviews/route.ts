import { ObjectId } from "mongodb"
import { z } from "zod"
import { ApiError, json, parseJson, withHandler } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/session"
import { gridBucket } from "@/lib/gridfs"
import { readReviews, reviewCollection, reviewLayout } from "@/lib/reviews"
import { Product } from "@/models/Product"

const settings = z.object({
  productId: z.string().regex(/^[a-f0-9]{24}$/),
  placement: z.enum(["home", "product", "both", "hidden"]),
  verified: z.boolean(),
})

export const GET = withHandler(async () => {
  await requireAdmin()
  return json({ reviews: await readReviews() })
})

export const POST = withHandler(async request => {
  await requireAdmin()
  const { mediaId, ...data } = await parseJson(request, settings.extend({ mediaId: z.string().regex(/^[a-f0-9]{24}$/) }))
  const collection = await reviewCollection()
  if (!await Product.exists({ _id: data.productId, active: true })) throw new ApiError(400, "Choose an active product")
  const file = await (await gridBucket()).find({ _id: new ObjectId(mediaId) }).next()
  const type = file?.metadata?.contentType
  if (!type || !/^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm))$/.test(type)) throw new ApiError(400, "Choose a photo or video")
  const review = { ...data, _id: mediaId, src: "/api/media/" + mediaId, video: type.startsWith("video/") }
  await collection.insertOne(review)
  return json({ review, reviews: await readReviews() }, 201)
})

export const PUT = withHandler(async request => {
  await requireAdmin()
  const { order } = await parseJson(request, z.object({ order: z.array(z.string().min(1)).min(1) }))
  const ids = new Set((await readReviews()).map(item => item._id))
  if (order.length !== ids.size || !order.every(id => ids.delete(id))) {
    throw new ApiError(409, "Reviews changed. Refresh before reordering.")
  }
  await (await reviewLayout()).updateOne({ _id: "store" }, { $set: { order } }, { upsert: true })
  return json({ reviews: await readReviews() })
})

export const DELETE = withHandler(async request => {
  await requireAdmin()
  const { _id } = await parseJson(request, z.object({ _id: z.string().min(1) }))
  if (!(await readReviews()).some(item => item._id === _id)) throw new ApiError(404, "Review unavailable")
  // Keep a tombstone so bundled reviews cannot reappear and shared media stays intact.
  await (await reviewLayout()).updateOne({ _id: "store" }, {
    $addToSet: { deleted: _id }, $pull: { order: _id },
  }, { upsert: true })
  return json({ reviews: await readReviews() })
})

export const PATCH = withHandler(async request => {
  await requireAdmin()
  const { _id, ...data } = await parseJson(request, settings.extend({ _id: z.string().min(1) }))
  const existing = (await readReviews()).find(item => item._id === _id)
  if (!existing) throw new ApiError(404, "Review unavailable")
  if (!await Product.exists({ _id: data.productId })) throw new ApiError(400, "Choose a product")
  const review = { ...existing, ...data }
  await (await reviewCollection()).replaceOne({ _id }, review, { upsert: true })
  return json({ review })
})
