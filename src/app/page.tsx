import type { Metadata } from "next"
import { HOME_TITLE, SITE_DESCRIPTION, pageMeta } from "@/lib/seo"
import { HomePage } from "@/views/HomePage"

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string }>
}): Promise<Metadata> {
  const { auth } = await searchParams
  return pageMeta({
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
    path: "/",
    absoluteTitle: true,
    noIndex: Boolean(auth),
  })
}

export default function Page() {
  return <HomePage />
}
