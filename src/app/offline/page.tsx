import { AlertIcon } from "@/components/ui/Motifs";
import { LinkButton } from "@/components/ui/Button";

export default function OfflinePage() {
  return (
    <main
      id="noi-dung"
      className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-4 py-10"
    >
      <div className="notice-warning w-full space-y-3 p-6">
        <div className="flex items-center gap-2 font-semibold text-status-warning">
          <AlertIcon className="h-5 w-5 shrink-0" />
          <h1 className="font-serif text-xl font-semibold leading-[1.3] text-status-warning">
            Đang mất kết nối mạng
          </h1>
        </div>
        <p className="text-sm leading-[1.6] text-status-warning">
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
