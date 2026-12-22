import { useLayoutEffect, useRef } from "react"
import { getLenis } from "@/hooks/useLenis"

export function useDrawer(open: boolean) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current
    if (!open || !el) return
    const root = document.documentElement
    const previous = root.style.overflow
    const lenis = getLenis()
    const resume = lenis && !lenis.isStopped
    if (resume) lenis.stop()
    root.style.overflow = "hidden"
    el.showModal()
    el.querySelector("[data-scroll-area]")?.scrollTo(0, 0)
    return () => {
      el.close()
      root.style.overflow = previous
      if (resume) lenis.start()
    }
  }, [open])
  return dialog
}
