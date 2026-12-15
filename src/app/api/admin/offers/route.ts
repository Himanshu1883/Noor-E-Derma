import { json, parseJson, withHandler } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/session"
import { connectDb } from "@/lib/db"
import { offerSchema } from "@/lib/validators"
import type { Offer } from "@/lib/offers"

async function templates() {
  await requireAdmin()
  const db = await connectDb()
  return db.connection.collection<Offer & { _id: string }>("offers")
}

export const GET = withHandler(async () => {
  const collection = await templates()
  const saved = await collection.find({}, { projection: { _id: 0, buy: 1, free: 1 } }).sort({ buy: 1, free: 1 }).toArray()
  return json({ offers: [{ buy: 1, free: 1 }, ...saved] })
})

export const POST = withHandler(async request => {
  const collection = await templates()
  const offer = await parseJson(request, offerSchema)
  if (offer.buy !== 1 || offer.free !== 1) {
    await collection.updateOne({ _id: offer.buy + "+" + offer.free }, { $setOnInsert: offer }, { upsert: true })
  }
  return json({ offer })
})
