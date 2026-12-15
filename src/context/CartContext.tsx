"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { bonusUnits } from "@/lib/offers"
import { api } from "@/lib/client"
import type { Product } from "@/data/products"

export type CartLine = {
  productId: string
  product: Product
  quantity: number
}

type CartContextValue = {
  lines: CartLine[]
  count: number
  subtotal: number
  ready: boolean
  add: (product: Product, quantity?: number) => Promise<boolean>
  remove: (id: string) => Promise<void>
  setQuantity: (id: string, quantity: number) => Promise<void>
  clear: () => Promise<void>
  refresh: () => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

function matches(line: CartLine, id: string, product?: Product) {
  return (
    line.productId === id ||
    line.product.id === id ||
    line.product.slug === id ||
    Boolean(product && (line.product.slug === product.slug || line.product.id === product.id))
  )
}

function normalize(payload: { lines?: CartLine[] }): CartLine[] {
  return (payload.lines ?? []).map((line) => ({
    productId: line.productId,
    product: line.product,
    quantity: line.quantity,
  }))
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([])
  const [ready, setReady] = useState(false)
  const linesRef = useRef(lines)
  const genRef = useRef(0)
  const queueRef = useRef(Promise.resolve())
  linesRef.current = lines

  const apply = useCallback((payload: { lines?: CartLine[] }) => {
    const next = normalize(payload)
    linesRef.current = next
    setLines(next)
  }, [])

  const enqueue = useCallback(<T,>(task: () => Promise<T>) => {
    const next = queueRef.current.then(task, task)
    queueRef.current = next.then(
      () => undefined,
      () => undefined,
    )
    return next
  }, [])

  const persist = useCallback(
    (productId: string, quantity: number, gen: number) =>
      enqueue(async () => {
        const data = await api<{ lines: CartLine[] }>("/api/cart", {
          method: "POST",
          body: JSON.stringify({ productId, quantity }),
        })
        if (genRef.current === gen) apply(data)
      }),
    [apply, enqueue],
  )

  const refresh = useCallback(async () => {
    const gen = genRef.current
    try {
      const data = await api<{ lines: CartLine[] }>("/api/cart")
      if (genRef.current !== gen) return
      apply(data)
    } catch {
      /* storefront still works without a live database */
    } finally {
      setReady(true)
    }
  }, [apply])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const add = useCallback(
    async (product: Product, quantity = 1) => {
      const prev = linesRef.current
      const hit = prev.find((line) => matches(line, product.slug, product))
      const nextQty = (hit?.quantity ?? 0) + quantity
      const next = hit
        ? prev.map((line) => (matches(line, product.slug, product) ? { ...line, quantity: nextQty } : line))
        : [...prev, { productId: product.slug, product, quantity: nextQty }]
      const gen = ++genRef.current
      linesRef.current = next
      setLines(next)
      try {
        await persist(product.slug, nextQty, gen)
        toast.success("Added to bag")
        return true
      } catch (err) {
        if (genRef.current !== gen) return false
        linesRef.current = prev
        setLines(prev)
        toast.error(err instanceof Error ? err.message : "Could not add to bag")
        return false
      }
    },
    [persist],
  )

  const remove = useCallback(
    async (id: string) => {
      const prev = linesRef.current
      const line = prev.find((item) => matches(item, id))
      const key = line?.product.slug ?? line?.productId ?? id
      const next = prev.filter((item) => !matches(item, id))
      const gen = ++genRef.current
      linesRef.current = next
      setLines(next)
      toast.success("Removed from bag")
      try {
        await persist(key, 0, gen)
      } catch (err) {
        if (genRef.current !== gen) return
        linesRef.current = prev
        setLines(prev)
        toast.error(err instanceof Error ? err.message : "Could not remove item")
      }
    },
    [persist],
  )

  const setQuantity = useCallback(
    async (id: string, quantity: number) => {
      if (quantity <= 0) {
        await remove(id)
        return
      }
      const prev = linesRef.current
      const line = prev.find((item) => matches(item, id))
      const key = line?.product.slug ?? line?.productId ?? id
      const next = prev.map((item) => (matches(item, id) ? { ...item, quantity } : item))
      const gen = ++genRef.current
      linesRef.current = next
      setLines(next)
      try {
        await persist(key, quantity, gen)
      } catch (err) {
        if (genRef.current !== gen) return
        toast.error(err instanceof Error ? err.message : "Could not update quantity")
        linesRef.current = prev
        setLines(prev)
      }
    },
    [persist, remove],
  )

  const clear = useCallback(async () => {
    const prev = linesRef.current
    const gen = ++genRef.current
    linesRef.current = []
    setLines([])
    try {
      await enqueue(async () => {
        await api("/api/cart", { method: "DELETE" })
      })
    } catch {
      if (genRef.current !== gen) return
      linesRef.current = prev
      setLines(prev)
    }
  }, [enqueue])

  const value = useMemo<CartContextValue>(() => {
    const count = lines.reduce((sum, line) => sum + line.quantity + bonusUnits(line.product.offer, line.quantity), 0)
    const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
    return { lines, count, subtotal, ready, refresh, add, remove, setQuantity, clear }
  }, [lines, ready, refresh, add, remove, setQuantity, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart must be used within CartProvider")
  return ctx
}
