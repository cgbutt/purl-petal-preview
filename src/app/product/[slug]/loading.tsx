export default function ProductLoading() {
  return (
    <div className="min-h-screen bg-cream py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-4 w-48 bg-brand-neutral rounded animate-pulse mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <div className="lg:col-span-7">
            <div className="aspect-square w-full bg-brand-neutral rounded-[20px] border border-brand-border/50 animate-pulse" />
          </div>
          <div className="lg:col-span-5 space-y-5">
            <div className="h-3 w-24 bg-brand-neutral rounded animate-pulse" />
            <div className="h-10 w-3/4 bg-brand-neutral rounded animate-pulse" />
            <div className="h-7 w-28 bg-brand-neutral rounded animate-pulse" />
            <div className="h-20 w-full bg-brand-neutral rounded-lg animate-pulse" />
            <div className="h-12 w-full bg-brand-neutral rounded-md animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
