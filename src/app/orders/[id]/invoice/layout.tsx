import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Invoice",
  robots: { index: false, follow: false, nocache: true },
}

export default function InvoicePreviewLayout({ children }: { children: React.ReactNode }) {
  return children
}
