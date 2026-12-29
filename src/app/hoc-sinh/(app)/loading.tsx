export default function StudentLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Đang tải trang">
      <p className="text-sm font-semibold text-ink-500">Đang tải…</p>
      <div className="panel space-y-3 p-5">
        <div className="h-5 w-2/3 rounded-sm bg-surface-sunken" />
        <div className="h-4 w-full rounded-sm bg-surface-sunken" />
        <div className="h-4 w-5/6 rounded-sm bg-surface-sunken" />
      </div>
      <div className="panel space-y-2 p-5">
        <div className="h-4 w-1/3 rounded-sm bg-surface-sunken" />
        <div className="h-4 w-full rounded-sm bg-surface-sunken" />
      </div>
    </div>
  );
}
