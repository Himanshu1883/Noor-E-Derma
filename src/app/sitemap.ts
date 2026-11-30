import type { MetadataRoute } from "next"
import { posts } from "@/data/blog"
import { collections } from "@/data/collections"
import { policies } from "@/data/policies"
import { getCatalog } from "@/data/products"
import { connectDb } from "@/lib/db"
import { absUrl } from "@/lib/seo"
import { Product } from "@/models/Product"

export const revalidate = 3600

function entry(
  path: string,
  opts: { changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number; lastModified?: Date },
): MetadataRoute.Sitemap[number] {
  return {
    url: absUrl(path),
    lastModified: opts.lastModified ?? new Date(),
    changeFrequency: opts.changeFrequency,
    priority: opts.priority,
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticPages: MetadataRoute.Sitemap = [
    entry("/", { changeFrequency: "weekly", priority: 1, lastModified: now }),
    entry("/shop", { changeFrequency: "weekly", priority: 0.95, lastModified: now }),
    entry("/how-to-use", { changeFrequency: "monthly", priority: 0.8, lastModified: now }),
    entry("/ingredients", { changeFrequency: "monthly", priority: 0.75, lastModified: now }),
    entry("/about", { changeFrequency: "monthly", priority: 0.7, lastModified: now }),
    entry("/faq", { changeFrequency: "monthly", priority: 0.7, lastModified: now }),
    entry("/blog", { changeFrequency: "weekly", priority: 0.7, lastModified: now }),
    entry("/contact", { changeFrequency: "yearly", priority: 0.55, lastModified: now }),
    entry("/track-order", { changeFrequency: "yearly", priority: 0.4, lastModified: now }),
    entry("/policies", { changeFrequency: "yearly", priority: 0.4, lastModified: now }),
  ]

  const collectionPages = collections.map((c) =>
    entry(`/shop/${c.slug}`, { changeFrequency: "weekly", priority: 0.8, lastModified: now }),
  )

  const catalog = getCatalog().filter((p) => p.hasDetailPage)
  const productBySlug = new Map(
    catalog.map((p) => [
      p.slug,
      entry(`/product/${p.slug}`, { changeFrequency: "weekly", priority: 0.9, lastModified: now }),
    ]),
  )

  try {
    await connectDb()
    const live = await Product.find({ active: true, hasDetailPage: true }).select("slug updatedAt").lean()
    for (const doc of live) {
      if (!doc.slug) continue
      productBySlug.set(
        doc.slug,
        entry(`/product/${doc.slug}`, {
          changeFrequency: "weekly",
          priority: 0.9,
          lastModified: doc.updatedAt ? new Date(doc.updatedAt) : now,
        }),
      )
    }
  } catch {
    // Catalog fallback is enough when Mongo is unreachable at build time.
  }

  const blogPages = posts.map((post) =>
    entry(`/blog/${post.slug}`, {
      changeFrequency: "monthly",
      priority: 0.65,
      lastModified: new Date(post.date),
    }),
  )

  const policyPages = policies.map((doc) =>
    entry(`/policies/${doc.slug}`, { changeFrequency: "yearly", priority: 0.35, lastModified: now }),
  )

  return [...staticPages, ...collectionPages, ...productBySlug.values(), ...blogPages, ...policyPages]
}
