"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { CardsSkeleton } from "@/components/Skeleton"
import { ProductCard } from "@/components/ProductCard"
import { HomeProductCard } from "@/components/HomeProductCard"
import { useMediaQuery, usePhoneViewport } from "@/hooks/useMedia"
import { PageHeader } from "@/components/page/PageHeader"
import { ShopFilterBar, ShopFilters } from "@/components/shop/ShopFilters"
import { StorefrontProductEditModal } from "@/components/shop/StorefrontProductEditModal"
import { useAuth } from "@/context/AuthContext"
import { productsFor, type Collection } from "@/data/collections"
import type { Product } from "@/data/products"
import { api, bustApi } from "@/lib/client"
import { sortProducts, type ShopSort } from "@/lib/shop"

function matchesCollection(product: Product, collection?: Collection) {
  if (!collection) return true
  if (product.categorySlugs?.includes(collection.slug)) return true
  if (collection.ids.includes(product.id) || collection.ids.includes(product.slug)) return true
  const sku = (product.sku ?? "").toUpperCase().replace(/-/g, "")
  return collection.ids.some((id) => id.replace(/-/g, "").toUpperCase() === sku)
}

function editKey(product: Product) {
  return product._id || product.sku || product.slug
}

export function ShopPage({ collection }: { collection?: Collection }) {
  const phone = usePhoneViewport()
  const { user } = useAuth()
  const isAdmin = user?.role === "admin"
  const [live, setLive] = useState<(Product & { stock: number })[] | null>()
  const [editKeyValue, setEditKeyValue] = useState<string | null>(null)
  const closeEdit = useCallback(() => setEditKeyValue(null), [])
  const catalog = useMemo(() => {
    if (live) return live.filter((p) => matchesCollection(p, collection))
    return productsFor(collection)
  }, [collection, live])
  const [sort, setSort] = useState<ShopSort>("featured")
  const compact = useMediaQuery("(width < 64rem)")
  const products = useMemo(() => sortProducts(catalog, sort), [catalog, sort])

  const loadLive = useCallback(() => {
    bustApi("/api/products")
    return api<{ products: (Product & { stock: number })[] }>("/api/products?limit=48")
      .then((d) => setLive(d.products))
      .catch(() => setLive(null))
  }, [])

  useEffect(() => {
    void loadLive()
  }, [loadLive])

  return (
    <main className="dewy min-h-dvh min-w-0 max-w-full overflow-x-clip pt-28 pb-24">
      <PageHeader
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: collection ? "/shop" : undefined },
          ...(collection ? [{ label: collection.title }] : []),
        ]}
        eyebrow={collection?.eyebrow ?? "Shop all"}
        title={collection ? collection.title : "All"}
        accent={collection ? collection.accent : "products"}
        lede={
          collection?.intro ??
          "Tan Eraser, Daily Detox Face Wash, the Tan Eraser Ritual Kit, and the Glow Duo."
        }
      />

      <div className="mx-auto mt-10 max-w-7xl px-5 max-lg:pb-[calc(4rem+env(safe-area-inset-bottom))] md:px-8">
        <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:items-start lg:gap-8">
          <aside className="sticky top-28 hidden lg:block">
            <ShopFilters collection={collection} sort={sort} onSort={setSort} />
          </aside>

          {live === undefined ? <CardsSkeleton /> : phone && !live ? (
            <p role="status">Couldn’t load products.
              {live === null && <button className="ml-3 underline" onClick={loadLive}>Retry</button>}
            </p>
          ) : products.length ? (
            <div className={phone ? "grid grid-cols-2 gap-x-3 gap-y-5" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
              {products.map((product) => phone && "stock" in product && typeof product.stock === "number" ? (
                <HomeProductCard key={product.slug} shop product={{ ...product, stock: product.stock }}
                  onAdminEdit={isAdmin ? () => setEditKeyValue(editKey(product)) : undefined} />
              ) : (
                <ProductCard
                  key={product._id || product.slug}
                  product={product}
                  compact
                  onAdminEdit={isAdmin ? () => setEditKeyValue(editKey(product)) : undefined}
                />
              ))}
            </div>
          ) : (
            <p className="mt-8 text-center text-ink/50">Nothing in this collection yet.</p>
          )}
        </div>
      </div>

      {compact && <ShopFilterBar collection={collection} sort={sort} onSort={setSort} />}

      {isAdmin && editKeyValue ? (
        <StorefrontProductEditModal productKey={editKeyValue} onClose={closeEdit} onSaved={loadLive} />
      ) : null}
    </main>
  )
}
