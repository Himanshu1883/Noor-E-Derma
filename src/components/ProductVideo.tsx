"use client"

import { useEffect, type RefObject } from "react"
import type { ProductImage } from "@/data/products"

export function playProductVideo(video: HTMLVideoElement | null) {
  if (video?.paused) {
    void video.play().catch(() => { /* Native controls stay available if playback is blocked. */ })
  }
}

export function ProductVideo({ media, videoRef }: {
  media: ProductImage
  videoRef: RefObject<HTMLVideoElement | null>
}) {
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = true
    playProductVideo(video)
    return () => video.pause()
  }, [media.src, videoRef])

  return (
    <video ref={videoRef} key={media.src} src={media.src} poster={media.poster}
      autoPlay muted playsInline controls aria-label={media.alt || "Product video"}
      className="relative size-full bg-black object-contain" />
  )
}
