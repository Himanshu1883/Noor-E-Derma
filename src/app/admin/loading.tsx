export default function AdminLoading() {
  return (
    <div role="status" aria-label="Loading admin" className="motion-safe:animate-pulse space-y-4">
      <div className="h-8 w-40 rounded-full bg-sage-50" />
      <div className="h-12 w-64 rounded-full bg-sage-50" />
      <div className="h-48 rounded-[24px] bg-white ring-1 ring-sage-100" />
    </div>
  )
}
