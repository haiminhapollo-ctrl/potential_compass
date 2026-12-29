import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BackChevron, SunStar } from "@/components/ui/Motifs";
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
      className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10"
    >
      <header className="space-y-3 text-center">
        <span
          className="mx-auto grid h-12 w-12 place-items-center rounded border border-brand-800 bg-brand-600 text-white"
          aria-hidden="true"
        >
          <SunStar className="h-7 w-7" />
        </span>
        <h1 className="font-serif text-2xl font-semibold leading-[1.3] text-ink-900">
          Đăng nhập Giáo viên / Quản trị
        </h1>
      </header>

      <Card>
        <form action={teacherLoginAction} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold text-ink-900">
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
            <label htmlFor="password" className="mb-2 block text-sm font-semibold text-ink-900">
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
          <Button type="submit" className="w-full">
            Đăng nhập
          </Button>
        </form>
      </Card>

      <p className="panel-sunken px-4 py-3 text-center text-xs leading-[1.6] text-ink-600">
        Mỗi thầy cô có tài khoản riêng do quản trị viên của trường cấp. Lần đầu đăng nhập bằng mật
        khẩu tạm, hệ thống sẽ yêu cầu đặt mật khẩu mới.
      </p>

      <p className="text-center text-sm">
        <Link
          href="/"
          className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-brand-600 underline hover:text-brand-800"
        >
          <BackChevron className="h-3.5 w-3.5 shrink-0" />
          Quay lại trang chủ
        </Link>
      </p>
    </main>
  );
}
