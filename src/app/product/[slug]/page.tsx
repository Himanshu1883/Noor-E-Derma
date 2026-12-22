import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/seo/JsonLd"
import { productFaqs } from "@/data/faq"
import { dailyDetox, getDetailProduct, glowDuo, tanEraser, tanEraserKit } from "@/data/products"
import { connectDb } from "@/lib/db"
import { breadcrumbLd, faqLd, firstProductImage, pageMeta, productLd } from "@/lib/seo"
import { Product } from "@/models/Product"
import { ProductPage } from "@/views/ProductPage"

export function generateStaticParams() {
  return [tanEraser, dailyDetox, tanEraserKit, glowDuo].map((product) => ({ slug: product.slug }))
}

type LiveProduct = {
  name: string
  description?: string
  slug: string
  sku?: string
  price: number
  images?: { src?: string; type?: string; alt?: string }[]
  rating?: number
  reviewCount?: number
  stock?: number
  faqs?: { q: string; a: string }[]
  tagline?: string
}

async function liveProduct(slug: string): Promise<LiveProduct | null> {
  try {
    await connectDb()
    return (await Product.findOne({ slug, active: true })
      .select("name description slug sku price images rating reviewCount stock faqs tagline")
      .lean()) as LiveProduct | null
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const catalog = getDetailProduct(slug)
  const product = catalog ?? (await liveProduct(slug))
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } }
  const description =
    ("description" in product && product.description) ||
    ("tagline" in product && product.tagline) ||
    `${product.name} by NOOR E DERMA.`
  return pageMeta({
    title: product.name,
    description,
    path: `/product/${slug}`,
    image: firstProductImage(product),
    keywords: [product.name, "NOOR E DERMA", "tan care", "skincare India"],
  })
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const catalog = getDetailProduct(slug)
  const live = await liveProduct(slug)
  const product = catalog ?? live
  if (!product) notFound()

  const faqs = productFaqs(slug, live?.faqs)

  return (
    <>
      <JsonLd
        data={[
          productLd({
            name: product.name,
            slug,
            description: product.description,
            sku: product.sku,
            price: product.price,
            images: product.images,
            rating: product.rating,
            reviewCount: product.reviewCount,
            stock: live?.stock,
          }),
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Shop", path: "/shop" },
            { name: product.name, path: `/product/${slug}` },
          ]),
          ...(faqs.length ? [faqLd(faqs)] : []),
        ]}
      />
      <ProductPage slug={slug} />
    </>
  )
}
