export default function StudentLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Đang tải trang">
      <div className="h-8 w-48 animate-pulse rounded-clay-sm bg-clay-sunken" />
      <div className="clay space-y-3 p-6">
        <div className="h-5 w-2/3 animate-pulse rounded bg-clay-sunken" />
        <div className="h-4 w-full animate-pulse rounded bg-clay-sunken" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-clay-sunken" />
        <div className="pt-2">
          <div className="h-11 w-40 animate-pulse rounded-clay-sm bg-clay-sunken" />
        </div>
      </div>
      <div className="clay space-y-2 p-5">
        <div className="h-4 w-1/3 animate-pulse rounded bg-clay-sunken" />
        <div className="h-4 w-full animate-pulse rounded bg-clay-sunken" />
      </div>
    </div>
  );
}
