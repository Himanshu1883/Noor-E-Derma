"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { ArrowDown, ArrowUp, ArrowUpToLine, Trash2 } from "lucide-react"
import { AdminBusy, AdminCard, AdminHeader, inputClass, labelClass } from "@/components/admin/ui"
import { api } from "@/lib/client"
import type { MediaReview } from "@/lib/reviews"

type ProductChoice = { _id: string; name: string; active: boolean }
const placements = { both: "Both pages", home: "Homepage only", product: "Product page only", hidden: "Hidden" }
const button = "rounded-full bg-sage-800 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"

async function upload(file: File, progress: (value: number) => void) {
  const token = crypto.randomUUID()
  const step = 3 * 1024 * 1024
  if (!file.size || file.size > step * 50) throw new Error("Choose a file up to 150 MB")
  for (let start = 0; start < file.size; start += step) {
    const query = new URLSearchParams({ token, size: String(file.size), index: String(start / step), type: file.type })
    const part = await api<{ id?: string }>("/api/admin/reviews/upload?" + query, {
      method: "POST", body: file.slice(start, start + step), headers: { "Content-Type": "application/octet-stream" },
    })
    progress(Math.min(100, Math.floor((start + step) * 100 / file.size)))
    if (part.id) return part.id
  }
  throw new Error("Upload incomplete")
}

export default function ReviewsPage() {
  const [data, setData] = useState<{ products: ProductChoice[]; reviews: MediaReview[] }>()
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState<MediaReview>()
  const [progress, setProgress] = useState<number>()
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState("")
  useEffect(() => {
    void Promise.all([api<{ products: ProductChoice[] }>("/api/admin/products"), api<{ reviews: MediaReview[] }>("/api/admin/reviews")])
      .then(([catalog, feed]) => setData({ ...catalog, ...feed })).catch(() => setFailed(true))
  }, [])
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const [updating, setUpdating] = useState(false)
  if (failed) return <p>Could not load reviews. Refresh to retry.</p>
  if (!data) return <AdminBusy />
  const busy = progress !== undefined || updating
  async function changeList(method: "PUT" | "DELETE", body: { order: string[] } | { _id: string }) {
    if (method === "DELETE" && !window.confirm("Delete this review from Admin and all storefront pages? You cannot undo this here.")) return
    setUpdating(true)
    try {
      const { reviews } = await api<{ reviews: MediaReview[] }>("/api/admin/reviews", {
        method, body: JSON.stringify(body),
      })
      setData(current => current && { ...current, reviews })
      if ("_id" in body && editing?._id === body._id) select()
      toast.success(method === "DELETE" ? "Review deleted" : "Review order saved")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update reviews")
    } finally { setUpdating(false) }
  }
  function move(from: number, to: number) {
    if (!data) return
    const order = data.reviews.map(item => item._id)
    order.splice(to, 0, ...order.splice(from, 1))
    void changeList("PUT", { order })
  }
  function select(review?: MediaReview) {
    setEditing(review)
    setFile(undefined)
    window.scrollTo({ top: 0 })
  }
  return (
    <>
      <AdminHeader eyebrow="Storefront" title="Reviews" description="Choose the reviewed product and where its photo or video appears." />
      <AdminCard className="mb-6 p-5 sm:p-6">
        <form key={editing?._id ?? "new"} onSubmit={async event => {
          event.preventDefault()
          const form = event.currentTarget
          const fields = new FormData(form)
          setProgress(0)
          try {
            const mediaId = editing ? undefined : await upload(file!, setProgress)
            const { review, reviews } = await api<{ review: MediaReview; reviews?: MediaReview[] }>("/api/admin/reviews", {
              method: editing ? "PATCH" : "POST",
              body: JSON.stringify({ _id: editing?._id, mediaId, productId: fields.get("productId"),
                placement: fields.get("placement"), verified: fields.has("verified") }),
            })
            setData({ ...data, reviews: reviews ?? data.reviews.map(r => r._id === review._id ? review : r) })
            form.reset()
            select()
            toast.success("Review saved")
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not save review")
          } finally { setProgress(undefined) }
        }}>
          <fieldset disabled={busy} className="grid min-w-0 gap-5 md:grid-cols-2">
            <legend className="mb-4 text-xl font-medium">{editing ? "Edit review" : "Add review"}</legend>
            <label><span className={labelClass}>Product *</span>
              <select className={inputClass} name="productId" required defaultValue={editing?.productId ?? ""}>
                <option value="">Select product</option>
                {data.products.filter(p => p.active || p._id === editing?.productId).map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </label>
            <label><span className={labelClass}>Show on</span>
              <select className={inputClass} name="placement" defaultValue={editing?.placement ?? "both"}>
                {Object.entries(placements).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </label>
            {!editing && <label className="min-w-0"><span className={labelClass}>Photo or video *</span>
              <input className={inputClass} type="file" required accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                onChange={e => setFile(e.target.files?.[0])} />
              <span className="text-xs text-ink/60">JPG, PNG, WebP, GIF, MP4 or WebM · Up to 150 MB</span>
            </label>}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="verified" defaultChecked={editing?.verified} /> I verified this customer review. Show the Verified badge.</label>
            {file && preview && (file.type.startsWith("video") ? <video src={preview} controls className="h-44 max-w-full" /> : <img alt="Review preview" src={preview} className="h-44 object-contain" />)}
            <div className="flex gap-4 md:col-span-2">
              <button className={button}>{progress !== undefined ? editing ? "Saving…" : "Uploading " + progress + "%" : editing ? "Save changes" : "Add review"}</button>
              {editing && <button type="button" onClick={() => select()}>Cancel</button>}
            </div>
          </fieldset>
        </form>
      </AdminCard>
      <h2 className="text-xl font-medium">Review order</h2>
      <p className="mt-1 mb-4 text-sm text-ink/65">Each page shows its selected reviews in this order. Changes save automatically.</p>
      <div className="grid gap-3">
        {data.reviews.map((review, index) => <AdminCard key={review._id} className="flex flex-wrap items-center gap-3 p-4">
          <span className="text-sm font-semibold text-ink/60">{index + 1}</span>
          {review.video ? <video muted preload="metadata" playsInline poster={review.poster} src={review.src} className="h-24 w-16 rounded-xl object-cover" /> :
            <img alt="" src={review.src} className="h-24 w-16 rounded-xl object-cover" />}
          <div className="min-w-0 flex-1">
            <p className="font-medium">{data.products.find(p => p._id === review.productId)?.name ?? "Product unavailable"}</p>
            <p className="text-sm text-ink/60">{placements[review.placement]} · {review.video ? "Video" : "Photo"}{review.verified && " · Verified"}</p>
          </div>
          <div className="flex w-full items-center justify-between gap-1 sm:w-auto sm:gap-3">
            <button disabled={busy || !index} className="flex h-11 items-center gap-1 text-sm disabled:opacity-35" onClick={() => move(index, 0)}><ArrowUpToLine size={16}/>First</button>
            <button disabled={busy || !index} aria-label={"Move review " + (index + 1) + " up"} className="grid size-11 place-items-center rounded-full bg-sage-50 disabled:opacity-35" onClick={() => move(index, index - 1)}><ArrowUp size={18}/></button>
            <button disabled={busy || index === data.reviews.length - 1} aria-label={"Move review " + (index + 1) + " down"} className="grid size-11 place-items-center rounded-full bg-sage-50 disabled:opacity-35" onClick={() => move(index, index + 1)}><ArrowDown size={18}/></button>
            <button disabled={busy} className="h-11 text-sm font-semibold text-sage-800 underline" onClick={() => select(review)}>Edit</button>
            <button disabled={busy} className="flex h-11 items-center gap-1 text-sm text-red-700" onClick={() => void changeList("DELETE", { _id: review._id })}><Trash2 size={15}/>Delete</button>
          </div>
        </AdminCard>)}
      </div>
    </>
  )
}
