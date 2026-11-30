import { redirect } from "next/navigation"
import { privatePageMeta } from "@/lib/seo"

export const metadata = privatePageMeta("Create account")

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const q = new URLSearchParams({ auth: "register" })
  if (next) q.set("next", next)
  redirect(`/?${q.toString()}`)
}
