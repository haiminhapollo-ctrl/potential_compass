import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BackChevron, BrandLogo } from "@/components/ui/Motifs";
import { teacherLoginAction } from "./actions";

const ERROR_MESSAGES: Record<string, string> = {
  empty: "Vui lòng nhập đầy đủ email và mật khẩu.",
  invalid: "Email hoặc mật khẩu không đúng.",
  locked:
    "Tài khoản tạm khóa 15 phút vì nhập sai mật khẩu nhiều lần. Thử lại sau hoặc nhờ quản trị viên đặt lại mật khẩu.",
  no_password: "Tài khoản chưa được cấp mật khẩu. Liên hệ quản trị viên của trường.",
  expired: "Phiên đăng nhập đã hết hạn (mật khẩu vừa được đổi). Vui lòng đăng nhập lại.",
};

export default async function TeacherLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main
      id="noi-dung"
      className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-16 md:py-24"
    >
      <header className="space-y-3 text-center">
        <span
          className="mx-auto grid h-12 w-12 place-items-center"
          aria-hidden="true"
        >
          <BrandLogo className="h-12 w-12" />
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1D1D1F]">
          Đăng nhập Giáo viên
        </h1>
        <p className="text-sm text-[#6E6E73]">Dành cho giáo viên và quản trị viên nhà trường</p>
      </header>

      <Card className="rounded-3xl">
        <form action={teacherLoginAction} className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium text-[#1D1D1F]">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="giaovien@truong.edu.vn"
              className="field-input"
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-[#1D1D1F]">
              Mật khẩu
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Mật khẩu của thầy cô"
              className="field-input"
              aria-describedby={error ? "loi-dang-nhap" : undefined}
              aria-invalid={error ? true : undefined}
              required
            />
            {error && (
              <p id="loi-dang-nhap" role="alert" className={error === "expired" ? "notice-warning mt-3" : "notice-error mt-3"}>
                {ERROR_MESSAGES[error] ?? "Có lỗi xảy ra. Vui lòng thử lại."}
              </p>
            )}
          </div>
          <Button type="submit" variant="primary" className="w-full">
            Đăng nhập
          </Button>
        </form>
      </Card>

      <p className="rounded-2xl border border-[#D2D2D7]/60 bg-[#FFFFFF] px-5 py-3.5 text-center text-xs leading-relaxed text-[#6E6E73]">
        Mỗi thầy cô có tài khoản riêng do quản trị viên của trường cấp. Lần đầu đăng nhập bằng mật
        khẩu tạm, hệ thống sẽ yêu cầu đặt mật khẩu mới.
      </p>

      <p className="text-center text-sm">
        <Link
          href="/"
          className="focus-ring apple-link inline-flex min-h-[44px] items-center gap-1.5 font-medium"
        >
          <BackChevron className="h-3.5 w-3.5 shrink-0" />
          Quay lại trang chủ
        </Link>
      </p>
    </main>
  );
}
