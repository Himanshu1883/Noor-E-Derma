import { Readable } from "node:stream"
import { pipeline } from "node:stream/promises"
import { Binary, ObjectId } from "mongodb"
import { z } from "zod"
import { ApiError, json, withHandler } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/session"
import { connectDb } from "@/lib/db"
import { gridBucket } from "@/lib/gridfs"

const partSize = 3 * 1024 * 1024
const schema = z.object({
  token: z.uuid(),
  index: z.coerce.number().int().min(0).max(49),
  size: z.coerce.number().int().positive().max(50 * partSize),
  type: z.enum(["video/mp4", "video/webm", "image/jpeg", "image/png", "image/webp", "image/gif"]),
})

// Keep each request small enough for the hosting platform. Stream the completed file into GridFS.
export const POST = withHandler(async request => {
  await requireAdmin()
  const { token, index, size, type } = schema.parse(Object.fromEntries(new URL(request.url).searchParams))
  const bytes = Buffer.from(await request.arrayBuffer())
  if (!bytes.length || bytes.length !== Math.min(partSize, size - index * partSize)) throw new ApiError(400, "Invalid upload size")
  const db = await connectDb()
  const parts = db.connection.collection<{ _id: string; batch: string; index: number; data: Binary; expires: Date }>("reviewParts")
  if (!index) await parts.createIndex({ expires: 1 }, { expireAfterSeconds: 0 })
  const batch = [token, size, type].join("/")
  const _id = batch + "/" + index
  await parts.replaceOne({ _id }, { batch, index, data: new Binary(bytes), expires: new Date(Date.now() + 3600000) }, { upsert: true })
  if ((index + 1) * partSize < size) return json({ pending: true })
  if (await parts.countDocuments({ batch }) !== index + 1) throw new ApiError(400, "Upload incomplete. Please retry.")
  const id = new ObjectId()
  const bucket = await gridBucket()
  async function* content() {
    for await (const part of parts.find({ batch }).sort({ index: 1 }).batchSize(1)) yield part.data.buffer
  }
  await pipeline(Readable.from(content()), bucket.openUploadStreamWithId(id, "review-" + id, { metadata: { contentType: type } }))
  await parts.deleteMany({ batch })
  return json({ id })
})
