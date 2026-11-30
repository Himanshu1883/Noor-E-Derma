import { AdminGate } from "@/components/admin/AdminGate"
import { AdminShell } from "@/components/admin/AdminShell"
import { privatePageMeta } from "@/lib/seo"

export const metadata = privatePageMeta("Admin console")

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminGate>
      <AdminShell>{children}</AdminShell>
    </AdminGate>
  )
}
