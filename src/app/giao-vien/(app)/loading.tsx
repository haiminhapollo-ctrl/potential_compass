export default function TeacherLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Đang tải trang">
      <p className="text-sm font-medium text-[#6E6E73]">Đang tải…</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="panel h-24 rounded-2xl bg-[#FFFFFF] p-5" />
        <div className="panel h-24 rounded-2xl bg-[#FFFFFF] p-5" />
        <div className="panel h-24 rounded-2xl bg-[#FFFFFF] p-5" />
      </div>
      <div className="panel space-y-3 rounded-3xl p-6 md:p-8">
        <div className="h-5 w-1/3 rounded-full bg-[#F5F5F7]" />
        <div className="h-4 w-full rounded-full bg-[#F5F5F7]" />
        <div className="h-4 w-4/5 rounded-full bg-[#F5F5F7]" />
      </div>
    </div>
  );
}
