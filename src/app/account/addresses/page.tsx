"use client"

import { MapPin, Plus } from "lucide-react"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { AccountCard, AccountTitle, AddressText, EmptyState, SectionHeading, action, fieldClass, labelClass, primary, secondary } from "@/components/account/ui"
import { useAuth } from "@/context/AuthContext"
import type { PublicAddress, PublicUser } from "@/lib/auth/types"
import { api } from "@/lib/client"

export default function AddressesPage() {
  const { user, applyUser } = useAuth()
  const [pending, setPending] = useState(false)
  const [editor, setEditor] = useState<PublicAddress | "new" | null>(null)
  const [removing, setRemoving] = useState<string>()
  const current = editor === "new" ? null : editor
  const addresses = user?.addresses ?? []
  const keepDefault = !addresses.length || !!current?.isDefault

  async function update(body: Record<string, unknown> | string) {
    if (pending) return
    setPending(true)
    const deleting = typeof body === "string"
    try {
      const result = await api<{ user: PublicUser }>("/api/account/addresses" + (deleting ? "?id=" + encodeURIComponent(body) : ""), {
        method: deleting ? "DELETE" : "POST",
        body: deleting ? undefined : JSON.stringify(body),
      })
      applyUser(result.user)
      setEditor(null)
      setRemoving(undefined)
      toast.success(deleting ? "Address removed" : "Address saved")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update your addresses")
    } finally {
      setPending(false)
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void update({
      ...Object.fromEntries(form),
      id: current?._id,
      country: current?.country || "India",
      isDefault: keepDefault || form.has("isDefault"),
    })
  }

  function makeDefault({ _id, ...address }: PublicAddress) {
    void update({ ...address, id: _id, isDefault: true })
  }

  function open(address: PublicAddress | "new") {
    setRemoving(undefined)
    setEditor(address)
    window.scrollTo(0, 0)
  }

  const add = <button type="button" className={primary} disabled={pending} onClick={() => open("new")}><Plus size={16} /> Add address</button>

  return (
    <>
      <AccountTitle title="Addresses">{!editor && addresses.length > 0 && add}</AccountTitle>
      {editor ? (
        <AccountCard>
          <SectionHeading title={current ? "Edit address" : "New address"} />
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Full name
              <input className={fieldClass} name="name" autoComplete="name" required minLength={2} maxLength={80} defaultValue={current?.name ?? user?.name} />
            </label>
            <label className={labelClass}>Phone number
              <input className={fieldClass} name="phone" type="tel" autoComplete="tel" required minLength={8} maxLength={20} defaultValue={current?.phone ?? user?.phone} />
            </label>
            <label className={labelClass + " sm:col-span-2"}>House number, building and street
              <input className={fieldClass} name="line1" autoComplete="address-line1" required minLength={4} maxLength={120} defaultValue={current?.line1} />
            </label>
            <label className={labelClass + " sm:col-span-2"}>Area or landmark (optional)
              <input className={fieldClass} name="line2" autoComplete="address-line2" maxLength={120} defaultValue={current?.line2} />
            </label>
            <label className={labelClass}>City
              <input className={fieldClass} name="city" autoComplete="address-level2" required minLength={2} maxLength={60} defaultValue={current?.city} />
            </label>
            <label className={labelClass}>PIN code
              <input className={fieldClass} name="pincode" autoComplete="postal-code" inputMode="numeric" required pattern="[0-9]{6}" maxLength={6} title="Enter a 6-digit PIN code" defaultValue={current?.pincode} />
            </label>
            <label className={labelClass}>State
              <input className={fieldClass} name="state" autoComplete="address-level1" required minLength={2} maxLength={60} defaultValue={current?.state} />
            </label>
            <label className={labelClass}>Address label
              <input className={fieldClass} name="label" required maxLength={40} defaultValue={current?.label || "Home"} />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="isDefault" className="size-4 accent-sage-800" defaultChecked={keepDefault} disabled={keepDefault} />
              Use as my default address
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" disabled={pending} className={primary}>{pending ? "Saving…" : "Save address"}</button>
              <button type="button" disabled={pending} className={secondary} onClick={() => setEditor(null)}>Cancel</button>
            </div>
          </form>
        </AccountCard>
      ) : addresses.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map(address => (
            <li key={address._id}>
              <AccountCard className="flex h-full flex-col">
                <SectionHeading title={address.label || "Home"}>
                  {address.isDefault && <span className="rounded-full bg-sage-50 px-3 py-1 text-xs font-medium text-sage-800">Default</span>}
                </SectionHeading>
                <div className="mb-4 flex-1"><AddressText address={address} /></div>
                {removing && removing === address._id ? (
                  <div className="border-t border-sage-100 pt-3 text-sm">
                    <p>Remove this address?</p>
                    <div className="flex flex-wrap gap-x-5">
                      <button type="button" className={action + " text-red-800"} disabled={pending} onClick={() => update(removing)}>Yes, remove</button>
                      <button type="button" className={action} disabled={pending} onClick={() => setRemoving(undefined)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-x-4 border-t border-sage-100 pt-1">
                    <button type="button" className={action} disabled={pending} onClick={() => open(address)}>Edit</button>
                    {!address.isDefault && <button type="button" className={action} disabled={pending} onClick={() => makeDefault(address)}>Set as default</button>}
                    <button type="button" className={action + " ml-auto text-red-800"} disabled={pending} onClick={() => setRemoving(address._id)}>Remove</button>
                  </div>
                )}
              </AccountCard>
            </li>
          ))}
        </ul>
      ) : (
        <AccountCard><EmptyState icon={MapPin} title="No saved addresses">{add}</EmptyState></AccountCard>
      )}
    </>
  )
}
