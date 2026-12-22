import type { ReactNode } from "react"

function Block({ className }: { className: string }) {
  return <div aria-hidden className={"rounded-lg bg-[#eee9e1] " + className} />
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return <div role="status" aria-label={label} className="w-full min-w-0 motion-safe:animate-pulse">{children}</div>
}

export function RowsSkeleton({ label = "Loading", count = 3 }: { label?: string; count?: number }) {
  return (
    <Frame label={label}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-sage-50 py-4">
          <Block className="size-16 shrink-0" />
          <div className="flex-1 space-y-3">
            <Block className="h-4 w-3/4" />
            <Block className="h-3 w-1/2" />
          </div>
          <Block className="h-4 w-12" />
        </div>
      ))}
    </Frame>
  )
}

export function CardsSkeleton({ count = 4, label = "Loading products" }: { count?: number; label?: string }) {
  return (
    <Frame label={label}>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="space-y-3">
            <Block className="aspect-square w-full !rounded-xl" />
            <Block className="h-4 w-5/6" />
            <Block className="h-4 w-1/2" />
            <Block className="h-11 w-full" />
          </div>
        ))}
      </div>
    </Frame>
  )
}

export function ProductSkeleton() {
  return (
    <Frame label="Loading product">
      <div className="mx-auto min-h-svh max-w-7xl bg-white px-4 py-4 md:px-8 md:pt-28">
        <Block className="mb-4 h-3 w-44" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <Block className="h-[36svh] !rounded-2xl md:h-[55svh]" />
            <div className="mt-3 flex gap-2">{[1,2,3].map(i => <Block key={i} className="size-12 md:size-20" />)}</div>
          </div>
          <div className="space-y-4">
            <Block className="h-8 w-3/4" /><Block className="h-4 w-2/5" />
            <Block className="h-6 w-1/3" /><Block className="h-14 w-full" />
            <Block className="h-12 w-full" />
          </div>
        </div>
      </div>
    </Frame>
  )
}

export function CheckoutSkeleton() {
  return (
    <Frame label="Loading checkout">
      <div className="mx-auto min-h-svh max-w-6xl px-4 py-5 md:px-8 md:pt-32">
        <div className="mb-5 flex items-center justify-between md:mb-7">
          <Block className="h-10 w-36 md:h-12" /><Block className="h-4 w-24" />
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-7">
          <div className="space-y-5 rounded-2xl border border-sage-100 bg-white p-4 max-lg:order-last sm:p-6">
            <Block className="h-6 w-36" />
            <div className="grid gap-4 sm:grid-cols-2">
              {[1,2,3,4,5,6,7].map(i => (
                <div key={i} className={i > 2 ? "space-y-2 sm:col-span-2" : "space-y-2"}>
                  <Block className="h-4 w-24" /><Block className="h-11" />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-5 rounded-2xl border border-sage-100 bg-white px-4 py-5 sm:px-6">
            <Block className="h-6 w-44" />
            <div className="flex gap-3 border-t border-sage-100 pt-4">
              <Block className="size-18" />
              <div className="flex-1 space-y-3">
                <Block className="h-4 w-4/5" /><Block className="h-3 w-1/3" />
                <Block className="h-7 w-2/3" /><Block className="h-9 w-24" />
              </div>
            </div>
            <Block className="h-11" /><Block className="h-4" /><Block className="h-4 w-2/3" />
            <Block className="h-6" /><Block className="h-4 w-3/5" />
          </div>
        </div>
      </div>
    </Frame>
  )
}

export function PageSkeleton() {
  return (
    <Frame label="Loading page">
      <div className="mx-auto min-h-svh max-w-7xl space-y-5 px-4 py-7 md:px-8 md:pt-28">
        <Block className="h-3 w-32" /><Block className="h-9 w-2/3 max-w-md" />
        <Block className="h-[28svh] !rounded-2xl" />
        <Block className="h-5 w-2/5" /><Block className="h-4 w-full" /><Block className="h-4 w-3/4" />
      </div>
    </Frame>
  )
}
