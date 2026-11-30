import type { MetadataRoute } from "next"
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/seo"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — ${SITE_TAGLINE}`,
    short_name: "Noor E Derma",
    description: SITE_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fbf6ea",
    theme_color: "#b8860b",
    lang: "en-IN",
    icons: [
      { src: "/favicon.png", sizes: "48x48", type: "image/png" },
      { src: "/assets/logo-nd.png", sizes: "192x192", type: "image/png" },
      { src: "/assets/logo-nd.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
