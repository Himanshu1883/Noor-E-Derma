"use client"

import { ArrowLeft, Download, Eye } from "lucide-react"
import Link from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react"
import { GoldButton } from "@/components/GoldButton"
import { Logo } from "@/components/Logo"
import { useAuth } from "@/context/AuthContext"
import { invoiceApiPath } from "@/lib/commerce/order-access"

type LoadState = "loading" | "ready" | "forbidden" | "pending" | "missing" | "error"

export default function InvoicePreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center bg-ivory text-sm text-ink/55">Preparing invoice…</div>
      }
    >
      <InvoicePreview />
    </Suspense>
  )
}

function InvoicePreview() {
  const { id } = useParams<{ id: string }>()
  const search = useSearchParams()
  const router = useRouter()
  const { user } = useAuth()
  const phoneFromQuery = search.get("phone") ?? ""
  const fromQuery = search.get("from") ?? ""
  const [phone, setPhone] = useState(phoneFromQuery)
  const [state, setState] = useState<LoadState>("loading")
  const [message, setMessage] = useState("")
  const [src, setSrc] = useState("")

  const load = useCallback(
    async (lookupPhone?: string) => {
      if (!id) return
      setState("loading")
      setMessage("")
      const res = await fetch(invoiceApiPath(id, { phone: lookupPhone, preview: true }), {
        credentials: "include",
      })
      if (res.ok) {
        const blob = await res.blob()
        const next = URL.createObjectURL(blob)
        setSrc((prev) => {
          if (prev) URL.revokeObjectURL(prev)
          return next
        })
        setState("ready")
        return
      }
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      const error = body?.error || "Could not open this invoice"
      setMessage(error)
      if (res.status === 403) setState("forbidden")
      else if (res.status === 409) setState("pending")
      else if (res.status === 404) setState("missing")
      else setState("error")
    },
    [id],
  )

  useEffect(() => {
    void load(phoneFromQuery || undefined)
    return () => {
      setSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return ""
      })
    }
  }, [load, phoneFromQuery])

  const onPhone = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const next = phone.replace(/\s+/g, "")
    const q = new URLSearchParams()
    if (next) q.set("phone", next)
    if (fromQuery) q.set("from", fromQuery)
    router.replace(`/orders/${encodeURIComponent(id)}/invoice${q.toString() ? `?${q}` : ""}`)
    await load(next)
  }

  const download = async () => {
    const res = await fetch(invoiceApiPath(id, { phone: phoneFromQuery || phone || undefined }), {
      credentials: "include",
    })
    if (!res.ok) return
    const blob = await res.blob()
    const href = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = href
    a.download = `NOOR-E-DERMA-Invoice-${id}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(href)
  }

  const backHref = (() => {
    const from = fromQuery
    if (from.startsWith("/") && !from.startsWith("//") && !from.includes("/invoice")) return from
    if (user?.role === "admin") return "/admin/orders"
    return `/account/orders/${encodeURIComponent(id)}`
  })()

  return (
    <div className="flex h-dvh flex-col bg-ivory text-ink">
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-sage-100 bg-white/80 px-4 py-3 backdrop-blur-md md:px-6">
        <Logo className="shrink-0" imgClassName="h-10" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] tracking-[0.16em] text-ink/40 uppercase">Invoice preview</p>
          <p className="truncate text-sm font-medium">{id}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {state === "ready" ? (
            <GoldButton size="sm" variant="outline" onClick={() => void download()}>
              <Download size={13} /> Download
            </GoldButton>
          ) : null}
          <Link
            href={backHref}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-medium tracking-[0.08em] text-sage-800 uppercase ring-1 ring-sage-200 hover:bg-sage-50"
          >
            <ArrowLeft size={13} /> Back
          </Link>
        </div>
      </header>

      {state === "ready" && src ? (
        <embed
          title={`Invoice ${id}`}
          src={src}
          type="application/pdf"
          className="h-0 min-h-0 w-full flex-1 bg-[#f3ead6]"
        />
      ) : (
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-16 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white ring-1 ring-sage-100">
            <Eye size={18} className="text-gold-deep" />
          </span>
          {state === "loading" ? (
            <>
              <h1 className="mt-5 text-3xl">Preparing invoice</h1>
              <p className="mt-2 text-sm text-ink/55">One moment while we open the PDF.</p>
            </>
          ) : null}
          {state === "pending" ? (
            <>
              <h1 className="mt-5 text-3xl">Not ready yet</h1>
              <p className="mt-2 text-sm text-ink/55">{message || "Invoice is available after the order is confirmed."}</p>
            </>
          ) : null}
          {state === "missing" ? (
            <>
              <h1 className="mt-5 text-3xl">Invoice not found</h1>
              <p className="mt-2 text-sm text-ink/55">That order ID is not on this account.</p>
            </>
          ) : null}
          {state === "error" ? (
            <>
              <h1 className="mt-5 text-3xl">Could not open invoice</h1>
              <p className="mt-2 text-sm text-ink/55">{message}</p>
            </>
          ) : null}
          {state === "forbidden" ? (
            <>
              <h1 className="mt-5 text-3xl">Confirm it is yours</h1>
              <p className="mt-2 text-sm text-ink/55">
                Enter the phone number used at checkout to preview this invoice.
              </p>
              <form onSubmit={(e) => void onPhone(e)} className="mt-6 flex flex-col gap-3 text-left">
                <label className="text-[11px] tracking-[0.14em] text-ink/45 uppercase" htmlFor="invoice-phone">
                  Checkout phone
                </label>
                <input
                  id="invoice-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  className="h-12 rounded-full bg-white px-4 text-sm ring-1 ring-sage-100 outline-none focus:ring-sage-400"
                />
                <GoldButton type="submit" className="mt-1 w-full">
                  Preview invoice
                </GoldButton>
              </form>
            </>
          ) : null}
        </main>
      )}
    </div>
  )
}
