import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BrandLogo } from "@/components/ui/Motifs";
import { ZaloBanner } from "@/components/student/ZaloBanner";
import { studentLoginAction } from "./actions";

const ERROR_MESSAGES: Record<string, string> = {
  empty: "Vui lòng nhập mã học sinh.",
  notfound: "Không tìm thấy mã học sinh này. Kiểm tra lại hoặc hỏi giáo viên.",
  expired: "Phiên đăng nhập đã hết hạn. Các câu em đã chọn vẫn còn trên máy, đăng nhập lại để làm tiếp.",
};

export default async function StudentLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex min-h-dvh flex-col bg-[#F5F5F7]">
      <ZaloBanner />
      <main
        id="noi-dung"
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-5 py-16 md:py-24"
      >
        <header className="space-y-3 text-center">
          <span
            className="mx-auto grid h-12 w-12 place-items-center"
            aria-hidden="true"
          >
            <BrandLogo className="h-12 w-12" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1D1D1F]">
            Đăng nhập học sinh
          </h1>
          <p className="text-sm leading-relaxed text-[#6E6E73]">
            Nhập mã học sinh do giáo viên cấp hoặc mã em tự tạo. Không cần email hay mật khẩu.
          </p>
        </header>

        <Card className="rounded-3xl">
          <form action={studentLoginAction} className="space-y-5">
            <div>
              <label htmlFor="studentCode" className="mb-2 block text-sm font-medium text-[#1D1D1F]">
                Mã học sinh
              </label>
              <input
                id="studentCode"
                name="studentCode"
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Ví dụ: HS001"
                className="field-input nums"
                aria-describedby={error ? "loi-dang-nhap" : undefined}
                aria-invalid={error && error !== "expired" ? true : undefined}
                required
              />
              {error && (
                <p
                  id="loi-dang-nhap"
                  role="alert"
                  className={error === "expired" ? "notice-warning mt-3" : "notice-error mt-3"}
                >
                  {ERROR_MESSAGES[error] ?? "Có lỗi xảy ra. Em thử lại."}
                </p>
              )}
            </div>
            <Button type="submit" variant="primary" className="w-full">
              Vào học
            </Button>
          </form>
        </Card>

        <div className="space-y-2.5 text-center text-sm text-[#6E6E73]">
          <p>
            Chưa có tài khoản?{" "}
            <Link href="/hoc-sinh/dang-ky" className="focus-ring apple-link font-medium">
              Tạo tài khoản học sinh
            </Link>
          </p>
          <p>
            <Link href="/" className="focus-ring text-xs text-[#6E6E73] transition-colors duration-200 hover:text-[#1D1D1F] hover:underline">
              Quay lại trang chủ
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
