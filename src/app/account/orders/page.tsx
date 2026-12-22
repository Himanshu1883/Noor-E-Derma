import Link from "next/link"
import { PackageSearch } from "lucide-react"
import { OrderList } from "@/components/account/OrderList"
import { AccountCard, AccountTitle, action } from "@/components/account/ui"

export default function OrdersPage() {
  return (
    <>
      <AccountTitle title="My orders">
        <Link className={action} href="/track-order"><PackageSearch size={16} /> Track order</Link>
      </AccountTitle>
      <AccountCard className="py-2 sm:py-3"><OrderList /></AccountCard>
    </>
  )
}
