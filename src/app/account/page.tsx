"use client"

import { ChevronRight, Heart, Headphones, Mail, MapPin, Pencil, Phone, ShieldCheck, ShoppingBag } from "lucide-react"
import Link from "next/link"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { OrderList } from "@/components/account/OrderList"
import { AccountCard, AddressText, SectionHeading, Verification, action, fieldClass, initials, labelClass, primary, secondary, thumbSrc } from "@/components/account/ui"
import { RowsSkeleton } from "@/components/Skeleton"
import { useAuth } from "@/context/AuthContext"
import { useWishlist } from "@/context/WishlistContext"
import type { PublicUser } from "@/lib/auth/types"
import { api } from "@/lib/client"
import { formatINR } from "@/lib/format"

const shortcuts = [
  { label: "Orders", href: "/account/orders", icon: ShoppingBag },
  { label: "Wishlist", href: "/account/wishlist", icon: Heart },
  { label: "Addresses", href: "/account/addresses", icon: MapPin },
]

function Profile({ user }: { user: PublicUser }) {
  const { applyUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    setPending(true)
    try {
      const result = await api<{ user: PublicUser }>("/api/account/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: form.get("name"), phone: form.get("phone") }),
      })
      applyUser(result.user)
      setEditing(false)
      toast.success("Profile updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update profile")
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-sage-100 bg-white">
      <div className="bg-linear-to-br from-[#f8ebd2] via-ivory to-white p-4 sm:p-6">
        <div className="flex items-center gap-3 sm:gap-5">
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full border-2 border-white bg-sage-800 font-display text-2xl text-ivory ring-1 ring-sage-200 sm:size-18 sm:text-3xl">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-[10px] font-medium tracking-[.18em] text-gold-deep uppercase sm:text-xs">My account</p>
            <h1 className="text-[clamp(1.5rem,7.4vw,1.8rem)] leading-none sm:text-4xl">{user.name}</h1>
          </div>
          {!editing && <button className={action + " px-1"} onClick={() => setEditing(true)} aria-label="Edit profile"><Pencil size={14} /> Edit</button>}
        </div>
        {editing ? (
          <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Full name
              <input name="name" autoComplete="name" defaultValue={user.name} required minLength={2} maxLength={80} className={fieldClass} />
            </label>
            <label className={labelClass}>Phone number
              <input name="phone" type="tel" autoComplete="tel" defaultValue={user.phone} maxLength={20} className={fieldClass} />
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" className={primary} disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
              <button type="button" className={secondary} disabled={pending} onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink/80 sm:text-sm">
            <div className="flex min-w-0 items-center gap-2"><Mail size={15} className="shrink-0 text-gold-deep" />{user.email}</div>
            {user.phone ? <div className="flex items-center gap-2"><Phone size={15} className="text-gold-deep" />{user.phone}</div> : (
              <button type="button" className="font-medium text-gold-deep underline underline-offset-2" onClick={() => setEditing(true)}>Add phone number</button>
            )}
            <Verification verified={user.emailVerified} />
          </div>
        )}
      </div>
      <nav aria-label="Account shortcuts" className="grid grid-cols-3 divide-x divide-sage-100 border-t border-sage-100 py-3 lg:hidden">
        {shortcuts.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex min-h-13 flex-col items-center justify-center gap-1.5 text-[13px] font-medium">
            <Icon size={20} strokeWidth={1.6} className="text-gold-deep" />{label}
          </Link>
        ))}
      </nav>
    </section>
  )
}

export default function AccountPage() {
  const { user } = useAuth()
  const { products, ready } = useWishlist()
  if (!user) return null
  const address = user.addresses.find(a => a.isDefault) ?? user.addresses[0]

  return (
    <>
      <Profile user={user} />
      <div className="grid items-start gap-4 sm:gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <AccountCard className="flex flex-col md:self-stretch">
          <SectionHeading title="Recent orders"><Link className={action} href="/account/orders" aria-label="View all orders">View all <ChevronRight size={14} /></Link></SectionHeading>
          <OrderList preview />
        </AccountCard>
        <div className="min-w-0 space-y-4 sm:space-y-5">
          <AccountCard>
            <SectionHeading title="Delivery address">
              <Link href="/account/addresses" className={action}>{address ? "Manage" : "Add"} <ChevronRight size={14} /></Link>
            </SectionHeading>
            {address ? <AddressText address={address} /> : <p className="text-sm text-ink/70">Save an address for faster checkout.</p>}
          </AccountCard>
          <AccountCard className="divide-y divide-sage-100 py-1 sm:py-1">
            <Link href="/account/security" className="flex min-h-15 items-center gap-3 py-3">
              <ShieldCheck className="shrink-0 text-gold-deep" size={19} />
              <span className="flex-1 text-sm font-medium">Password &amp; security</span><ChevronRight size={16} />
            </Link>
            <Link href="/account/help" className="flex min-h-15 items-center gap-3 py-3">
              <Headphones className="shrink-0 text-gold-deep" size={19} />
              <span className="flex-1 text-sm font-medium">Help &amp; support</span><ChevronRight size={16} />
            </Link>
          </AccountCard>
        </div>
      </div>
      <AccountCard>
        <SectionHeading title="My wishlist">
          <Link className={action} href="/account/wishlist">View all {ready && products.length > 0 ? "(" + products.length + ")" : ""} <ChevronRight size={14} /></Link>
        </SectionHeading>
        {!ready ? <RowsSkeleton label="Loading wishlist" count={1} /> : products.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {products.slice(0, 3).map(product => (
              <li key={product.slug}>
                <Link href={"/product/" + product.slug} className="flex items-center gap-3 rounded-xl bg-[#fcfaf6] p-2.5">
                  <img src={thumbSrc(product.images) || undefined} alt="" className="size-16 shrink-0 rounded-lg object-contain" />
                  <span className="text-sm font-medium">{product.name}<span className="mt-1 block text-ink/75">{formatINR(product.price)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-ink/70">Tap the heart on a product to save it here.</p>}
      </AccountCard>
    </>
  )
}
