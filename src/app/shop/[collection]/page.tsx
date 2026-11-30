import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { collections, getCollection } from "@/data/collections"
import { pageMeta } from "@/lib/seo"
import { ShopPage } from "@/views/ShopPage"

export function generateStaticParams() {
  return collections.map((c) => ({ collection: c.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ collection: string }> }): Promise<Metadata> {
  const { collection: slug } = await params
  const collection = getCollection(slug)
  if (!collection) return { title: "Shop", robots: { index: false, follow: false } }
  const title = `${collection.title} ${collection.accent}`.trim()
  return pageMeta({
    title,
    description: collection.intro,
    path: `/shop/${slug}`,
  })
}

export default async function Page({ params }: { params: Promise<{ collection: string }> }) {
  const { collection: slug } = await params
  const collection = getCollection(slug)
  if (!collection) notFound()
  return <ShopPage collection={collection} />
}
