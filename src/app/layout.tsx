import type { Metadata, Viewport } from "next"
import { AppShell } from "@/app/shell"
import { Providers } from "@/app/providers"
import { JsonLd } from "@/components/seo/JsonLd"
import {
  DEFAULT_OG_IMAGE,
  HOME_TITLE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_ORIGIN,
  organizationLd,
  websiteLd,
} from "@/lib/seo"
import "@/index.css"

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: HOME_TITLE,
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_ORIGIN }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "shopping",
  keywords: SITE_KEYWORDS,
  referrer: "origin-when-cross-origin",
  formatDetection: { email: false, address: false, telephone: false },
  alternates: {
    canonical: SITE_ORIGIN,
    languages: {
      "en-IN": SITE_ORIGIN,
      "x-default": SITE_ORIGIN,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_ORIGIN,
    siteName: SITE_NAME,
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: HOME_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/assets/logo-nd.png", type: "image/png" },
      { url: "/favicon.png", type: "image/png" },
    ],
    apple: "/assets/logo-nd.png",
    shortcut: "/assets/logo-nd.png",
  },
  other: {
    "geo.region": "IN",
    "geo.placename": "India",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
}

const themeScript = `(function(){document.documentElement.dataset.theme="a";try{localStorage.setItem("nd-theme","a")}catch(e){}})()`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-theme="a" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Arapey:ital@0;1&family=Archivo:ital,wght@0,400;0,500;0,600;1,400&family=Roboto:wght@500&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <JsonLd data={[organizationLd(), websiteLd()]} />
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  )
}
