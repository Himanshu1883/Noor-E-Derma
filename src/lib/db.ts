import mongoose from "mongoose"
import { ApiError } from "@/lib/api"
import { env } from "@/lib/env"
import { logger } from "@/lib/logger"

mongoose.set("transactionAsyncLocalStorage", true)

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null; uri: string }

const globalForMongo = globalThis as typeof globalThis & { __mongoose?: Cache }

const cache: Cache = globalForMongo.__mongoose ?? { conn: null, promise: null, uri: "" }
globalForMongo.__mongoose = cache

export async function connectDb() {
  if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is not set")
  }

  if (cache.uri !== env.mongodbUri) {
    if (cache.conn) {
      await cache.conn.disconnect().catch(() => undefined)
    }
    cache.conn = null
    cache.promise = null
    cache.uri = env.mongodbUri
  }

  if (cache.conn?.connection.readyState === 1) return cache.conn

  if (!cache.promise) {
    cache.promise = mongoose.connect(env.mongodbUri, {
      dbName: env.mongodbDb,
      maxPoolSize: 10,
      minPoolSize: 1,
      family: 4,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 20_000,
      maxIdleTimeMS: 60_000,
    })
  }

  try {
    cache.conn = await cache.promise
    return cache.conn
  } catch (err) {
    cache.promise = null
    cache.conn = null
    throw err
  }
}

export function dbReady() {
  return Boolean(env.mongodbUri)
}

export async function commerceTransaction<T>(work: () => Promise<T>) {
  const db = await connectDb()
  try {
    return await db.connection.transaction(work)
  } catch (error) {
    // The driver can wrap the standalone transaction error as a retryable-write error.
    const cause = error instanceof Error && "originalError" in error ? error.originalError : error
    if (cause instanceof Error && /Transaction numbers are only allowed on a replica set member or mongos/i.test(cause.message)) {
      logger.error("commerce_transactions_unavailable", { reason: "MongoDB rejected a transaction on a standalone server" })
      throw new ApiError(503, "Order updates are temporarily unavailable.", "COMMERCE_TRANSACTIONS_UNAVAILABLE")
    }
    throw error
  }
}
