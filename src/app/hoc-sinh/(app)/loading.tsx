export default function StudentLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Đang tải trang">
      <p className="text-sm font-medium text-[#6E6E73]">Đang tải…</p>
      <div className="panel space-y-3 rounded-3xl p-6 md:p-8">
        <div className="h-5 w-2/3 rounded-full bg-[#F5F5F7]" />
        <div className="h-4 w-full rounded-full bg-[#F5F5F7]" />
        <div className="h-4 w-5/6 rounded-full bg-[#F5F5F7]" />
      </div>
      <div className="panel space-y-2.5 rounded-3xl p-6 md:p-8">
        <div className="h-4 w-1/3 rounded-full bg-[#F5F5F7]" />
        <div className="h-4 w-full rounded-full bg-[#F5F5F7]" />
      </div>
    </div>
  );
}
