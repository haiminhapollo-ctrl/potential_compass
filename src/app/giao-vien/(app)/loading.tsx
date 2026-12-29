export default function TeacherLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Đang tải trang">
      <p className="text-sm font-semibold text-ink-500">Đang tải…</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="panel h-24 bg-surface-sunken p-4" />
        <div className="panel h-24 bg-surface-sunken p-4" />
        <div className="panel h-24 bg-surface-sunken p-4" />
      </div>
      <div className="panel space-y-3 p-5">
        <div className="h-5 w-1/3 rounded-sm bg-surface-sunken" />
        <div className="h-4 w-full rounded-sm bg-surface-sunken" />
        <div className="h-4 w-4/5 rounded-sm bg-surface-sunken" />
      </div>
    </div>
  );
}
