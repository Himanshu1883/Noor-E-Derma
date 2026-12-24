"use client"

import { ChevronLeft, ChevronRight, Play, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { ProductLink, ReelCart, ReelPlayer, ResultImage, Verified } from "@/components/ReelPlayer"
import type { StoreMedia } from "@/hooks/useStoreMedia"
import "./reviews.css"

function Preview({ item, playing }: { item: StoreMedia; playing: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = video.current
    if (!el || !playing) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => {
      if (document.hidden || reduced.matches) el.pause()
      else {
        el.muted = true
        void el.play().catch(() => { /* The viewer also has manual controls. */ })
      }
    }
    sync()
    document.addEventListener("visibilitychange", sync)
    reduced.addEventListener("change", sync)
    return () => {
      document.removeEventListener("visibilitychange", sync)
      reduced.removeEventListener("change", sync)
      el.pause()
    }
  }, [playing])
  return (
    <>
      {item.video ? <video ref={video} muted playsInline loop aria-hidden="true" className="size-full object-cover"
        poster={item.poster} src={item.src} preload={item.poster ? "none" : "metadata"} /> : <ResultImage item={item} />}
      {item.verified && <Verified />}
      {item.video && <span className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-full bg-black/55 text-white">
        <Play size={15} fill="currentColor" aria-hidden />
      </span>}
    </>
  )
}

type Props = { items?: StoreMedia[]; videos?: boolean; floating?: boolean }

export function Reviews({ items, videos = false, floating = false }: Props) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(false)
  const [past, setPast] = useState(false)
  const [nearEnd, setNearEnd] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const track = useRef<HTMLDivElement>(null)
  const start = useRef({ x: 0, y: 0 })
  const count = items?.length ?? 0

  useEffect(() => {
    const node = track.current
    if (!node || !count) return
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.intersectionRatio >= 0.35)
      setPast(entry.boundingClientRect.bottom <= 0)
    }, { threshold: [0, 0.35] })
    observer.observe(node)
    return () => observer.disconnect()
  }, [count])

  useEffect(() => {
    if (!floating || !past || dismissed) return
    const boundary = document.querySelector("#reviews, #faq, footer")
    if (!boundary) return
    const observer = new IntersectionObserver(([entry]) => {
      setNearEnd(entry.boundingClientRect.top < window.innerHeight)
    })
    observer.observe(boundary)
    return () => observer.disconnect()
  }, [floating, past, dismissed])

  if (!items) return videos ? <div className="mx-auto my-6 h-80 max-w-xl rounded-xl bg-sage-50" aria-label="Loading videos" /> : null
  if (!count) return null
  const current = index % count
  const move = (dir: number) => setIndex(i => (i + count + dir) % count)
  const show = (i: number) => {
    // Stop any gallery video the shopper started before opening the viewer.
    document.querySelectorAll<HTMLVideoElement>("main video").forEach(video => video.pause())
    setIndex(i)
    setOpen(true)
  }
  const id = videos ? "watch-shop" : "reviews"
  const title = videos ? "Watch & shop" : "Customer reviews"
  const pair = count === 2
  const offsets = count < 3 ? items.map((_, i) => i) :
    count === 3 ? [-1, 0, 1] : count === 4 ? [-1, 0, 1, 2] : [-2, -1, 0, 1, 2]
  return (
    <section id={id} className="store-reels" data-visible={visible} aria-label={title} aria-roledescription="carousel">
      <h2>{title}</h2>
      <div ref={track} className="reel-track" data-count={count}
        onTouchStart={e => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={e => {
          const dx = start.current.x - e.changedTouches[0].clientX
          const dy = start.current.y - e.changedTouches[0].clientY
          if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx))
        }}
        onKeyDown={e => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault()
            move(e.key === "ArrowLeft" ? -1 : 1)
          }
        }}>
        {offsets.map(offset => {
          const i = pair ? offset : (current + offset + count) % count
          const item = items[i]
          const active = i === current
          return (
            <article key={item.src} className="reel-card" data-active={active} data-offset={offset}
              aria-label={`${item.product.name}, ${i + 1} of ${count}`}>
              <button type="button" className="reel-media"
                aria-label={(item.video ? "Watch " : "View ") + item.product.name + " " + (i + 1)}
                aria-haspopup="dialog" onClick={() => show(i)}>
                <Preview item={item} playing={visible && active && !open} />
              </button>
              <ProductLink item={item} />
              <ReelCart item={item} />
            </article>
          )
        })}
        {count > 2 && ([-1, 1] as const).map(dir => (
          <button type="button" key={dir} className="reel-arrow" data-dir={dir}
            aria-label={(dir < 0 ? "Previous" : "Next") + (videos ? " video" : " review")}
            onClick={() => move(dir)}>
            {dir < 0 ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>
        ))}
      </div>
      {floating && !dismissed && past && !nearEnd && !open && <div className="reel-bubble">
        <button type="button" aria-label="Open product videos" className="block size-full overflow-hidden rounded-full" onClick={() => show(current)}>
          <Preview item={items[current]} playing />
        </button>
        <button type="button" aria-label="Dismiss video preview" className="absolute -top-3 -right-2 grid size-9 place-items-center" onClick={() => setDismissed(true)}>
          <X size={21} className="rounded-full bg-sage-800 p-1 text-white" />
        </button>
      </div>}
      {open && <ReelPlayer items={items} index={current} step={move} close={() => setOpen(false)} />}
    </section>
  )
}
