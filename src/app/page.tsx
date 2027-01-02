import Link from "next/link";
import { LinkButton } from "@/components/ui/Button";
import { BrandLogo } from "@/components/ui/Motifs";

const INTRO_STEPS = [
  {
    order: 1,
    title: "Khám phá",
    description: "Trả lời tình huống gần gũi, gắn với thực tế đời sống.",
  },
  {
    order: 2,
    title: "Trải nghiệm",
    description: "Thử làm việc nhỏ 3–5 phút mỗi ngày — sửa điện, trồng trọt, xây dựng...",
  },
  {
    order: 3,
    title: "Định hướng",
    description: "Xem nhóm nghề phù hợp và lộ trình học tập tiếp theo.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-[#F5F5F7] text-[#1D1D1F]">
      {/* Sticky Frosted Navbar */}
      <header className="apple-navbar">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
          <Link href="/" className="focus-ring flex items-center gap-2.5 rounded-full">
            <span className="grid h-8 w-8 shrink-0 place-items-center" aria-hidden="true">
              <BrandLogo className="h-8 w-8" />
            </span>
            <span className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Potential Compass
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/giao-vien/dang-nhap"
              className="focus-ring hidden rounded-full px-4 py-2 text-sm font-normal text-[#1D1D1F] transition-colors duration-200 hover:text-[#0071E3] sm:inline-flex"
            >
              Giáo viên
            </Link>
            <LinkButton href="/hoc-sinh/dang-nhap" variant="primary" className="min-h-[38px] px-5 py-1.5 text-sm">
              Đăng nhập
            </LinkButton>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="noi-dung" className="mx-auto max-w-5xl px-5 sm:px-6">
        <section className="py-16 text-center md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6E6E73]">
            Hướng nghiệp dành cho học sinh lớp 8–9 ở vùng cao
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight text-[#1D1D1F] sm:text-5xl md:text-6xl">
            Sau lớp 9, em nên học nghề hay học tiếp THPT?
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg font-normal leading-relaxed text-[#6E6E73] md:text-xl">
            Qua các hoạt động ngắn, gần gũi với cuộc sống, Potential Compass giúp em từng bước tìm
            ra câu trả lời.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <LinkButton href="/hoc-sinh/dang-nhap" variant="primary" className="w-full sm:w-auto">
              Đăng nhập học sinh
            </LinkButton>
            <LinkButton href="/hoc-sinh/dang-ky" variant="secondary" className="w-full sm:w-auto">
              Tạo tài khoản học sinh
            </LinkButton>
          </div>
        </section>

        {/* 3-Step Journey Cards */}
        <section aria-label="Hành trình 3 bước" className="pb-16 md:pb-24">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {INTRO_STEPS.map((step) => (
              <div
                key={step.order}
                className="rounded-3xl border border-[#D2D2D7]/60 bg-[#FFFFFF] p-6 md:p-8"
              >
                <span className="nums inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F7] text-xs font-semibold text-[#1D1D1F]">
                  {step.order}
                </span>
                <h2 className="mt-4 text-lg font-semibold tracking-tight text-[#1D1D1F]">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6E73]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Role Entry Cards */}
        <section className="pb-16 md:pb-24" aria-label="Đăng nhập và tạo tài khoản">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-3xl border border-[#D2D2D7]/60 bg-[#FFFFFF] p-6 md:p-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
                  Dành cho học sinh
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1D1D1F]">
                  Mỗi ngày 3–5 phút, hiểu thêm về chính em
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6E73]">
                  Nhập mã học sinh do thầy cô cấp hoặc tự tạo tài khoản mới để bắt đầu.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <LinkButton href="/hoc-sinh/dang-nhap" variant="primary" className="w-full sm:w-auto">
                  Đăng nhập học sinh
                </LinkButton>
                <LinkButton href="/hoc-sinh/dang-ky" variant="secondary" className="w-full sm:w-auto">
                  Tạo tài khoản
                </LinkButton>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-[#D2D2D7]/60 bg-[#FFFFFF] p-6 md:p-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
                  Dành cho giáo viên
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1D1D1F]">
                  Quản lý lớp và theo dõi học sinh
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6E73]">
                  Theo dõi tiến độ khảo sát, hoạt động trải nghiệm và hồ sơ sở thích theo từng lớp.
                </p>
              </div>
              <div className="mt-6">
                <LinkButton href="/giao-vien/dang-nhap" variant="neutral" className="w-full sm:w-auto">
                  Đăng nhập giáo viên
                </LinkButton>
              </div>
            </div>
          </div>
        </section>

        {/* Footer (Founder Contact) */}
        <footer className="border-t border-[#D2D2D7]/80 py-8 text-center">
          <p className="text-xs leading-relaxed text-[#6E6E73]">
            Liên hệ / góp ý:{" "}
            <span className="font-medium text-[#1D1D1F]">Nguyễn Hải Minh</span> (Founder) ·{" "}
            <a
              href="mailto:haiminh.apollo@gmail.com"
              className="focus-ring apple-link"
            >
              haiminh.apollo@gmail.com
            </a>
          </p>
        </footer>
      </main>
    </div>
  );
}
