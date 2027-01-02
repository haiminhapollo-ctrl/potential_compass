import { AlertIcon } from "@/components/ui/Motifs";
import { LinkButton } from "@/components/ui/Button";

export default function OfflinePage() {
  return (
    <main
      id="noi-dung"
      className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 py-16"
    >
      <div className="notice-warning w-full space-y-4 rounded-3xl p-6 md:p-8">
        <div className="flex items-center gap-2.5 font-semibold text-status-warning">
          <AlertIcon className="h-5 w-5 shrink-0" />
          <h1 className="text-xl font-semibold tracking-tight text-status-warning">
            Đang mất kết nối mạng
          </h1>
        </div>
        <p className="text-sm leading-relaxed text-status-warning">
          Trang này chưa được lưu sẵn trên máy nên chưa mở được khi mất mạng. Các bài em đã làm vẫn
          được lưu tạm trên máy và sẽ gửi đi khi có mạng lại.
        </p>
        <div className="pt-1">
          <LinkButton href="/hoc-sinh/trai-nghiem" variant="secondary" className="w-full">
            Thử quay lại trang trải nghiệm nghề
          </LinkButton>
        </div>
      </div>
    </main>
  );
}
