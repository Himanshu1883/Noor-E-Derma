import { useEffect, useState, useSyncExternalStore } from "react"

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    onChange()
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [query])

  return matches
}

export function usePrefersReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)")
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas")
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"))
  } catch {
    return false
  }
}

/** 3D only on capable devices that haven't asked for reduced motion. Desktop-gated unless `allowNarrow`. */
export function useShouldRender3D(opts?: { allowNarrow?: boolean }) {
  const reduced = usePrefersReducedMotion()
  const wide = useMediaQuery("(min-width: 768px)")
  const allowNarrow = Boolean(opts?.allowNarrow)
  const [capable, setCapable] = useState(false)

  useEffect(() => {
    const cores = navigator.hardwareConcurrency || 8
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    const powerOk = allowNarrow || (cores >= 4 && !conn?.saveData)
    setCapable(powerOk && hasWebGL())
  }, [allowNarrow])

  return !reduced && capable && (allowNarrow || wide)
}

const phoneQuery = "(max-width: 767.98px)"

function subscribePhone(onChange: () => void) {
  const media = window.matchMedia(phoneQuery)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

export function usePhoneViewport() {
  return useSyncExternalStore(subscribePhone, () => window.matchMedia(phoneQuery).matches, () => null)
}
