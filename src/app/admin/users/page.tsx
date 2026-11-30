"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Search, Users } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { AdminBusy, AdminCard, AdminHeader, EmptyState, fieldClass, formatDate, initials, Pill, statusTone } from "@/components/admin/ui"
import { UserRoleSelect } from "@/components/admin/UserRoleSelect"
import { useAuth } from "@/context/AuthContext"
import { api } from "@/lib/client"

type Address = {
  label?: string
  phone?: string
  line1?: string
  city?: string
  state?: string
  pincode?: string
}

type User = {
  _id: string
  name: string
  email: string
  role: string
  status: string
  phone?: string
  googleId?: string
  createdAt?: string
  lastLoginAt?: string
  emailVerifiedAt?: string
  orderCount?: number
  addresses?: Address[]
}

export default function AdminUsers() {
  const router = useRouter()
  const { user: me } = useAuth()
  const [users, setUsers] = useState<User[] | null>(null)
  const [q, setQ] = useState("")
  const load = () => api<{ users: User[] }>("/api/admin/users").then((d) => setUsers(d.users))
  useEffect(() => {
    void load()
  }, [])

  const visible = useMemo(() => {
    const list = users ?? []
    const needle = q.trim().toLowerCase()
    if (!needle) return list
    return list.filter((u) => [u.name, u.email, u.phone, u.role, ...(u.addresses ?? []).map((a) => `${a.city} ${a.pincode}`)].join(" ").toLowerCase().includes(needle))
  }, [users, q])

  const customers = (users ?? []).filter((u) => u.role === "customer").length
  const admins = (users ?? []).filter((u) => u.role === "admin").length

  return (
    <div>
      <AdminHeader
        eyebrow="Accounts"
        title="Users"
        description="Change a role to Admin for dashboard access. Open a row for address and full orders."
      />

      {users == null ? (
        <AdminBusy label="Loading users" />
      ) : (
        <>
          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            <AdminCard className="min-w-0 p-3 sm:p-4">
              <p className="truncate text-[11px] tracking-[0.16em] text-ink/45 uppercase">Accounts</p>
              <p className="mt-1 font-display text-3xl">{users.length}</p>
            </AdminCard>
            <AdminCard className="min-w-0 p-3 sm:p-4">
              <p className="truncate text-[11px] tracking-[0.16em] text-ink/45 uppercase">Customers</p>
              <p className="mt-1 font-display text-3xl">{customers}</p>
            </AdminCard>
            <AdminCard className="min-w-0 p-3 sm:p-4">
              <p className="truncate text-[11px] tracking-[0.16em] text-ink/45 uppercase">Admins</p>
              <p className="mt-1 font-display text-3xl">{admins}</p>
            </AdminCard>
          </div>

          <div className="mt-4">
            <label className="relative block w-full max-w-sm">
              <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink/35" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone" className={`${fieldClass} pl-9`} />
            </label>
          </div>

          <AdminCard className="mt-4 overflow-hidden">
            {visible.length ? (
              <table className="w-full table-fixed text-left text-sm">
                <thead className="bg-sage-50/60 text-[11px] tracking-[0.16em] text-ink/45 uppercase">
                  <tr>
                    <th className="w-[46%] px-4 py-3 font-medium">Person</th>
                    <th className="w-[20%] pr-2 font-medium">Role</th>
                    <th className="w-[18%] font-medium">Orders</th>
                    <th className="w-[16%] pr-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((u) => {
                    const address = u.addresses?.find((a) => a.city) ?? u.addresses?.[0]
                    const place = [address?.city, address?.pincode].filter(Boolean).join(" ")
                    return (
                      <tr
                        key={u._id}
                        className="cursor-pointer border-t border-sage-50 hover:bg-sage-50/50"
                        onClick={() => router.push(`/admin/users/${u._id}`)}
                      >
                        <td className="px-4 py-3">
                          <Link href={`/admin/users/${u._id}`} className="flex min-w-0 items-center gap-3 hover:text-sage-800">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sage-50 text-[11px] font-medium text-sage-800">
                              {initials(u.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium">{u.name}</p>
                              <p className="truncate text-[11px] text-ink/50">{u.email}</p>
                              <p className="truncate text-[11px] text-ink/40">
                                {u.phone || address?.phone || (u.googleId ? "Google" : "Email")}
                                {place ? ` · ${place}` : ""}
                              </p>
                            </div>
                          </Link>
                        </td>
                        <td className="pr-2">
                          <UserRoleSelect
                            userId={u._id}
                            role={u.role}
                            disabled={me?.id === u._id}
                            onUpdated={() => void load()}
                          />
                        </td>
                        <td>
                          <Link href={`/admin/users/${u._id}`} className="text-sage-700 hover:underline">
                            {u.orderCount ?? 0} orders
                          </Link>
                          <p className="text-[11px] text-ink/40">Joined {formatDate(u.createdAt)}</p>
                        </td>
                        <td className="pr-4">
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation()
                              const status = u.status === "active" ? "disabled" : "active"
                              try {
                                await api(`/api/admin/users/${u._id}`, { method: "PATCH", body: JSON.stringify({ status }) })
                                toast.success("User updated")
                                await load()
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : "Failed")
                              }
                            }}
                          >
                            <Pill tone={statusTone(u.status)}>{u.status}</Pill>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              <EmptyState icon={<Users size={22} />} title="No users yet" body="New accounts from email or Google sign-in will appear in this list." />
            )}
          </AdminCard>
        </>
      )}
    </div>
  )
}
