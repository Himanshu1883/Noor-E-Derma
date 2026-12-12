import mongoose from "mongoose"
import { ApiError } from "@/lib/api"
import { connectDb } from "@/lib/db"
import { availableStock } from "@/lib/catalog"
import { InventoryLog } from "@/models/InventoryLog"
import { Product } from "@/models/Product"

type StockLine = { productId: string; quantity: number }

export async function releaseStock(lines: StockLine[], orderId: string, note: string) {
  for (const line of lines) {
    await Product.updateOne(
      { _id: line.productId, releasedOrders: { $ne: orderId }, reserved: { $gte: line.quantity } },
      { $inc: { reserved: -line.quantity }, $addToSet: { releasedOrders: orderId } },
    )
    await InventoryLog.updateOne({ productId: line.productId, orderId, type: "release" },
      { $setOnInsert: { quantity: -line.quantity, note } }, { upsert: true })
  }
}

export async function commitStock(lines: StockLine[], orderId: string, reserved: boolean) {
  for (const line of lines) {
    const available = reserved
      ? { reserved: { $gte: line.quantity }, stock: { $gte: line.quantity } }
      : { $expr: { $gte: [{ $subtract: ["$stock", { $ifNull: ["$reserved", 0] }] }, line.quantity] } }
    const change = await Product.updateOne(
      { _id: line.productId, soldOrders: { $ne: orderId }, ...available },
      { $inc: { stock: -line.quantity, ...(reserved ? { reserved: -line.quantity } : {}) }, $addToSet: { soldOrders: orderId } },
    )
    if (!change.modifiedCount && !await Product.exists({ _id: line.productId, soldOrders: orderId })) {
      throw new ApiError(409, "An item sold out before the order could be confirmed.", "INSUFFICIENT_STOCK")
    }
    await InventoryLog.updateOne({ productId: line.productId, orderId, type: "sale" },
      { $setOnInsert: { quantity: -line.quantity, note: "Order confirmed" } }, { upsert: true })
  }
}

// Restore only lines actually applied before an incomplete stock commit.
export async function undoStock(lines: StockLine[], orderId: string, reserved: boolean) {
  for (const line of lines) {
    await Product.updateOne({ _id: line.productId, soldOrders: orderId },
      { $inc: { stock: line.quantity, ...(reserved ? { reserved: line.quantity } : {}) }, $pull: { soldOrders: orderId } })
    await InventoryLog.deleteOne({ productId: line.productId, orderId, type: "sale" })
  }
}

export async function restock(productId: string, quantity: number, actorId?: string, note = "Restock") {
  await connectDb()
  if (quantity === 0) throw new ApiError(400, "Quantity cannot be zero")
  const current = await Product.findById(productId)
  if (!current) throw new ApiError(404, "Product not found")
  const nextStock = Math.max(0, (current.stock ?? 0) + quantity)
  const doc = await Product.findByIdAndUpdate(productId, { $set: { stock: nextStock } }, { returnDocument: "after" })
  if (!doc) throw new ApiError(404, "Product not found")
  await InventoryLog.create({
    productId,
    type: quantity > 0 ? "restock" : "adjust",
    quantity,
    actorId,
    note,
  })
  return doc
}

export function assertCanSell(stock: number, reserved: number, qty: number) {
  if (availableStock({ stock, reserved }) < qty) {
    throw new ApiError(409, "Not enough stock for this item")
  }
}

export function oid(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new ApiError(400, "Invalid id")
  return new mongoose.Types.ObjectId(id)
}
