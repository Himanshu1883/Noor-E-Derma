import { NextResponse } from "next/server"
import { googleAuthUrl } from "@/lib/auth/google"
import { publicSiteOrigin } from "@/lib/env"

export async function GET(request: Request) {
  try {
    const next = new URL(request.url).searchParams.get("next") ?? ""
    const url = await googleAuthUrl(request, next)
    return NextResponse.redirect(url)
  } catch (err) {
    const origin = publicSiteOrigin(request)
    const message = err instanceof Error ? err.message : "Google sign-in failed"
    return NextResponse.redirect(`${origin}/?auth=login&error=${encodeURIComponent(message)}`)
  }
}
