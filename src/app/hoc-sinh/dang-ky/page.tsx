import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { BrandLogo } from "@/components/ui/Motifs";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { ZaloBanner } from "@/components/student/ZaloBanner";
import { getRepository } from "@/lib/data";
import { studentRegisterAction } from "./actions";

export const dynamic = "force-dynamic";

const SELF_STUDY_NAMES = new Set(["Tự học — Lớp 8", "Tự học — Lớp 9"]);

const ERROR_MESSAGES: Record<string, string> = {
  name: "Vui lòng nhập họ và tên từ 2 đến 60 ký tự.",
  code_invalid:
    "Mã học sinh cần dài 3–20 ký tự, chỉ gồm chữ không dấu (A–Z), số (0–9), dấu gạch ngang (-) hoặc gạch dưới (_).",
  code_taken:
    "Mã học sinh này đã có người dùng. Em hãy chọn mã khác hoặc đăng nhập bằng mã đó.",
  class: "Vui lòng chọn lớp học hoặc chế độ tự học.",
};

export default async function StudentRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const repo = getRepository();
  const schools = await repo.listSchools();

  const schoolClasses = (
    await Promise.all(
      schools.map(async (school) => {
        const classes = await repo.listClasses(school.id);
        return classes
          .filter((cls) => !SELF_STUDY_NAMES.has(cls.name))
          .map((cls) => ({
            id: cls.id,
            label: schools.length > 1 ? `${cls.name} · ${school.name}` : `Lớp ${cls.name}`,
          }));
      }),
    )
  ).flat();

  return (
    <div className="flex min-h-dvh flex-col bg-[#F5F5F7]">
      <ZaloBanner />
      <main
        id="noi-dung"
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-5 py-16 md:py-24"
      >
        <header className="space-y-3 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center" aria-hidden="true">
            <BrandLogo className="h-12 w-12" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1D1D1F]">
            Tạo tài khoản học sinh
          </h1>
          <p className="text-sm leading-relaxed text-[#6E6E73]">
            Chọn một mã dễ nhớ để đăng nhập lần sau. Không cần email hay mật khẩu.
          </p>
        </header>

        <Card className="rounded-3xl">
          <form action={studentRegisterAction} className="space-y-5">
            {error && (
              <p id="loi-dang-ky" role="alert" className="notice-error">
                {ERROR_MESSAGES[error] ?? "Có lỗi xảy ra. Em kiểm tra lại và thử lại nhé."}
              </p>
            )}

            <div>
              <label
                htmlFor="displayName"
                className="mb-2 block text-sm font-medium text-[#1D1D1F]"
              >
                Họ và tên
              </label>
              <input
                id="displayName"
                name="displayName"
                type="text"
                autoComplete="name"
                placeholder="Ví dụ: Lò Văn An"
                minLength={2}
                maxLength={60}
                className="field-input"
                aria-invalid={error === "name" ? true : undefined}
                required
              />
            </div>

            <div>
              <label
                htmlFor="studentCode"
                className="mb-2 block text-sm font-medium text-[#1D1D1F]"
              >
                Mã học sinh em tự chọn
              </label>
              <input
                id="studentCode"
                name="studentCode"
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Ví dụ: AN9A1 hoặc HS2026"
                minLength={3}
                maxLength={20}
                className="field-input nums"
                aria-describedby="goi-y-ma"
                aria-invalid={error === "code_invalid" || error === "code_taken" ? true : undefined}
                required
              />
              <p id="goi-y-ma" className="mt-1.5 text-xs text-[#6E6E73]">
                Gồm 3–20 ký tự chữ không dấu hoặc số. Nhớ ghi lại mã này để lần sau đăng nhập.
              </p>
            </div>

            <div>
              <label
                htmlFor="classSelection"
                className="mb-2 block text-sm font-medium text-[#1D1D1F]"
              >
                Lớp học
              </label>
              <select
                id="classSelection"
                name="classSelection"
                defaultValue="self:G9"
                className="field-input"
                aria-invalid={error === "class" ? true : undefined}
                required
              >
                {schoolClasses.length > 0 && (
                  <optgroup label="Lớp tại trường">
                    {schoolClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.label}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Tự học / Chưa có lớp">
                  <option value="self:G8">Tự học — Lớp 8</option>
                  <option value="self:G9">Tự học — Lớp 9</option>
                </optgroup>
              </select>
            </div>

            <SubmitButton variant="primary" className="w-full" pendingText="Đang tạo tài khoản…">
              Tạo tài khoản và bắt đầu
            </SubmitButton>
          </form>
        </Card>

        <div className="space-y-2.5 text-center text-sm text-[#6E6E73]">
          <p>
            Đã có mã học sinh?{" "}
            <Link href="/hoc-sinh/dang-nhap" className="focus-ring apple-link font-medium">
              Đăng nhập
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
