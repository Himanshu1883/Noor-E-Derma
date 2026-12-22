"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { AccountCard, AccountTitle, SectionHeading, Verification, action, fieldClass, primary } from "@/components/account/ui"
import { PasswordField } from "@/components/PasswordField"
import { useAuth } from "@/context/AuthContext"
import { api } from "@/lib/client"

export default function SecurityPage() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const changePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (pending) return
    const form = new FormData(e.currentTarget)
    setPending(true)
    try {
      const data = await api<{ message: string }>("/api/account/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword") }),
      })
      toast.success(data.message)
      await logout({ silent: true })
      router.replace("/?auth=login")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change password")
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <AccountTitle title="Security" />
      <div className="grid items-start gap-4 md:grid-cols-2">
        <AccountCard>
          <SectionHeading title="Change password" />
          <form onSubmit={changePassword} className="space-y-4">
            <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" className={fieldClass + " !pr-12"} />
            <PasswordField label="New password" name="newPassword" autoComplete="new-password" minLength={8} className={fieldClass + " !pr-12"} />
            <p className="text-[13px] leading-relaxed text-ink/75">Use 8 to 72 characters with at least one letter and one number. After saving, you’ll need to sign in again.</p>
            <button type="submit" className={primary + " w-full"} disabled={pending}>
              {pending ? "Updating…" : "Update password"}
            </button>
          </form>
          <Link className={action + " mt-1"} href="/forgot-password">Forgot your password?</Link>
        </AccountCard>
        <AccountCard>
          <SectionHeading title="Account protection" />
          <p className="mb-2 text-sm">{user?.email}</p>
          <Verification verified={!!user?.emailVerified} />
          {!user?.emailVerified && <p className="mt-2 text-[13px] text-ink/75">Check your inbox for the verification link.</p>}
          <div className="mt-5 border-t border-sage-100 pt-5">
            <h3 className="text-xl">Two-factor authentication</h3>
            <p className="mt-1 text-sm text-ink/70">Unavailable for this account.</p>
          </div>
        </AccountCard>
      </div>
    </>
  )
}
