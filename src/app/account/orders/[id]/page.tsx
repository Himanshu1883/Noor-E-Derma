"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { AccountCard, AccountTitle, action, formatDate } from "@/components/account/ui"
import { RowsSkeleton } from "@/components/Skeleton"
import { OrderTracker, type TrackPayload } from "@/components/order/OrderTracker"
import { api } from "@/lib/client"

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  return <OrderView key={id} id={id} />
}

function OrderView({ id }: { id: string }) {
  const [track, setTrack] = useState<TrackPayload | null>()
  const [tab, setTab] = useState<"details" | "track">("track")

  useEffect(() => {
    let active = true
    api<{ track: TrackPayload }>("/api/orders/" + encodeURIComponent(id))
      .then(data => { if (active) setTrack(data.track) })
      .catch(() => { if (active) setTrack(null) })
    return () => { active = false }
  }, [id])

  if (track === undefined) return <RowsSkeleton label="Loading order" />
  if (!track) return (
    <AccountCard>
      <h1 className="text-2xl">We couldn’t load this order</h1>
      <Link href="/account/orders" className={action}>Return to orders</Link>
    </AccountCard>
  )

  return (
    <>
      <AccountTitle title="Order details">
        <span className="text-[13px] text-ink/70">Placed {formatDate(track.createdAt)}</span>
      </AccountTitle>
      <OrderTracker track={track} tab={tab} onTab={setTab} />
    </>
  )
}
