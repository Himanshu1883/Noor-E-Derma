"use client"

import { ArrowRight, LockKeyhole, ShoppingBag, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { BagItems } from "@/components/BagItems"
import { RowsSkeleton } from "@/components/Skeleton"
import { useAuth } from "@/context/AuthContext"
import { useCart, type CartLine } from "@/context/CartContext"
import { useUI } from "@/context/UIContext"
import { useDrawer } from "@/hooks/useDrawer"
import { formatINR } from "@/lib/format"

export function CartDrawer() {
  const { cartOpen, setCartOpen, openAuth } = useUI()
  const { user, loading } = useAuth()
  const { lines, subtotal, count, setQuantity, ready } = useCart()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const ref = useDrawer(cartOpen)
  const close = () => {
    setError(undefined)
    setCartOpen(false)
  }
  const action = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-sage-800 px-5 text-[15px] font-medium text-white disabled:opacity-60"

  async function change(line: CartLine, quantity: number) {
    if (busy) return
    setBusy(true)
    setError(undefined)
    const key = line.productId || line.product.slug
    try {
      const message = await setQuantity(key, quantity)
      if (ref.current?.open) setError(message)
    } finally { setBusy(false) }
  }

  return (
    <dialog ref={ref} data-lenis-prevent aria-labelledby="bag-title" onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close() }}
      className="bag-drawer fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-clip bg-transparent text-ink backdrop:bg-ink/40">
      {cartOpen && <div className="absolute inset-y-0 right-0 flex w-[min(96vw,440px)] flex-col bg-white pt-[env(safe-area-inset-top)] shadow-xl">
        <header className="flex min-h-16 shrink-0 items-center gap-3 border-b border-sage-100 px-4 sm:px-6">
          <ShoppingBag size={21} strokeWidth={1.6} />
          <h2 id="bag-title" className="text-2xl">Your bag</h2>
          {ready && <span className="rounded-full bg-sage-50 px-2.5 py-1 text-xs font-medium">{count} {count === 1 ? "item" : "items"}</span>}
          <button className="ml-auto grid size-11 place-items-center rounded-full hover:bg-sage-50" aria-label="Close cart" onClick={close}><X size={21} /></button>
        </header>
        <div data-scroll-area className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6">
          {!ready || (busy && !lines.length) ? <RowsSkeleton label="Updating bag" count={1} /> : lines.length ? (
            <BagItems lines={lines} busy={busy} onChange={change} />
          ) : (
            <div className="mx-auto flex min-h-full max-w-64 flex-col items-center justify-center gap-5 py-6 text-center">
              <span className="grid size-20 place-items-center rounded-full bg-ivory text-gold-deep"><ShoppingBag size={34} strokeWidth={1.4} /></span>
              <p className="font-display text-3xl">Your bag is empty</p>
              <Link href="/shop" className={action} onClick={close}>Shop skincare <ArrowRight size={17} /></Link>
            </div>
          )}
        </div>
        {ready && lines.length > 0 && <footer className="shrink-0 border-t border-sage-100 bg-[#fdf9f3] px-4 pt-4 pb-[max(.5rem,env(safe-area-inset-bottom))] sm:px-6">
          {error && <p role="alert" className="mb-3 text-sm text-red-800">{error}</p>}
          <div className="flex items-center justify-between text-lg font-semibold" aria-live="polite">
            <span>Subtotal</span><span>{formatINR(subtotal)}</span>
          </div>
          <p className="mt-1 mb-4 text-xs text-ink/70">Shipping and coupons are calculated at checkout.</p>
          {user && !busy ? (
            <Link href="/checkout" onClick={close} className={action}><LockKeyhole size={16} /> Checkout <ArrowRight size={17} /></Link>
          ) : (
            <button type="button" disabled={busy || loading} onClick={() => { close(); openAuth("login", { next: "/checkout" }) }} className={action}>
              <LockKeyhole size={16} /> {busy ? "Updating bag…" : loading ? "Checkout" : "Sign in to checkout"} <ArrowRight size={17} />
            </button>
          )}
          <button className="min-h-11 w-full text-sm font-medium" onClick={close}>Continue shopping</button>
        </footer>}
      </div>}
    </dialog>
  )
}
