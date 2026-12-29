export default function TeacherLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Đang tải trang">
      <div className="h-8 w-56 animate-pulse rounded-clay-sm bg-clay-sunken" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="clay h-28 animate-pulse bg-clay-sunken/50 p-5" />
        <div className="clay h-28 animate-pulse bg-clay-sunken/50 p-5" />
        <div className="clay h-28 animate-pulse bg-clay-sunken/50 p-5" />
      </div>
      <div className="clay space-y-3 p-6">
        <div className="h-5 w-1/3 animate-pulse rounded bg-clay-sunken" />
        <div className="h-4 w-full animate-pulse rounded bg-clay-sunken" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-clay-sunken" />
      </div>
    </div>
  );
}
