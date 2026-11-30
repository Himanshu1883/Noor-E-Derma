import { AccountShell } from "@/components/account/AccountShell"
import { privatePageMeta } from "@/lib/seo"

export const metadata = privatePageMeta("My Account")

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>
}
