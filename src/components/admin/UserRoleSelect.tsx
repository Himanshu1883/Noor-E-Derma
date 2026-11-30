"use client"

import { useState } from "react"
import { toast } from "sonner"
import { api } from "@/lib/client"

type Role = "customer" | "admin"

export function UserRoleSelect({
  userId,
  role,
  disabled,
  onUpdated,
}: {
  userId: string
  role: string
  disabled?: boolean
  onUpdated?: (role: Role) => void
}) {
  const current: Role = role === "admin" ? "admin" : "customer"
  const [pending, setPending] = useState(false)

  return (
    <select
      value={current}
      disabled={disabled || pending}
      aria-label="User role"
      className="max-w-full min-w-0 rounded-full bg-ivory px-2.5 py-1.5 text-[12px] font-medium tracking-wide text-ink outline-none ring-1 ring-sage-100 focus:ring-gold/50 disabled:cursor-not-allowed disabled:opacity-60"
      onClick={(e) => e.stopPropagation()}
      onChange={async (e) => {
        const next = e.target.value as Role
        if (next === current) return
        setPending(true)
        try {
          await api(`/api/admin/users/${userId}`, { method: "PATCH", body: JSON.stringify({ role: next }) })
          toast.success(
            next === "admin"
              ? "Admin access granted. They can open the dashboard after they refresh or sign in again."
              : "Admin access removed.",
          )
          onUpdated?.(next)
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not update role")
        } finally {
          setPending(false)
        }
      }}
    >
      <option value="customer">Customer</option>
      <option value="admin">Admin</option>
    </select>
  )
}
