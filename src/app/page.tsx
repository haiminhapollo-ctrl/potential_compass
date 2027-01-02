import Link from "next/link";
import { LinkButton } from "@/components/ui/Button";
import { BrocadeRule, BrandLogo } from "@/components/ui/Motifs";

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
    <main
      id="noi-dung"
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-4 py-8 sm:px-5 sm:py-12"
    >
      <div>
        {/* 1. Brand Header */}
        <header className="space-y-4">
          <div className="flex items-center gap-3">
            <span
              className="grid h-11 w-11 shrink-0 place-items-center"
              aria-hidden="true"
            >
              <BrandLogo className="h-11 w-11" />
            </span>
            <div>
              <p className="font-serif text-xl font-semibold leading-[1.3] text-ink-900">
                Potential Compass
              </p>
              <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
                Hướng nghiệp dành cho học sinh lớp 8–9 ở vùng cao
              </p>
            </div>
          </div>

          {/* Single ultra-thin monochrome heritage brocade rule strictly on landing/home header */}
          <BrocadeRule />
        </header>

        {/* 2. Value Proposition (Hero) */}
        <section className="pb-5 pt-6">
          <h1 className="font-serif text-2xl font-semibold leading-[1.3] text-ink-900">
            Sau lớp 9, em nên học nghề hay học tiếp THPT?
          </h1>
          <p className="mt-2.5 text-sm leading-[1.6] text-ink-600">
            Qua các hoạt động ngắn, gần gũi với cuộc sống, Potential Compass giúp em từng bước tìm
            ra câu trả lời:
          </p>
        </section>

        {/* 3. 3-Step Journey */}
        <section aria-label="Hành trình 3 bước" className="panel-sunken p-4 sm:p-5">
          <ol className="space-y-3.5">
            {INTRO_STEPS.map((step) => (
              <li key={step.order} className="flex items-start gap-3">
                <span className="nums mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
                  {step.order}
                </span>
                <p className="text-sm leading-[1.6] text-ink-800">
                  <strong className="font-semibold text-ink-900">{step.title}:</strong>{" "}
                  <span className="text-ink-600">{step.description}</span>
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* 4. Action Group (CTAs) */}
        <section className="mt-6 space-y-3" aria-label="Đăng nhập và tạo tài khoản">
          <LinkButton
            href="/hoc-sinh/dang-nhap"
            variant="primary"
            className="min-h-[48px] w-full uppercase tracking-[0.04em]"
          >
            Đăng nhập học sinh
          </LinkButton>

          <LinkButton
            href="/hoc-sinh/dang-ky"
            variant="secondary"
            className="min-h-[48px] w-full border-brand-600 uppercase tracking-[0.04em] text-brand-600 hover:bg-brand-50"
          >
            Tạo tài khoản học sinh
          </LinkButton>

          <Link
            href="/giao-vien/dang-nhap"
            className="focus-ring mt-2 flex min-h-[56px] items-center justify-between gap-3 rounded border border-border-interactive bg-surface-card px-4 py-3 text-ink-800 hover:bg-surface-sunken"
          >
            <span>
              <span className="block text-sm font-semibold text-ink-900">
                Đăng nhập giáo viên
              </span>
              <span className="block text-xs text-ink-500">
                Quản lý lớp và theo dõi học sinh
              </span>
            </span>
            <span className="text-sm font-semibold text-brand-600" aria-hidden="true">
              →
            </span>
          </Link>
        </section>
      </div>

      {/* 5. Footer (Founder Contact) */}
      <footer className="mt-10 border-t border-border-passive pt-4 text-center">
        <p className="text-xs leading-relaxed text-ink-500">
          Liên hệ / góp ý:{" "}
          <span className="font-semibold text-ink-800">Nguyễn Hải Minh</span> (Founder) ·{" "}
          <a
            href="mailto:haiminh.apollo@gmail.com"
            className="focus-ring underline decoration-border-passive hover:text-brand-600 hover:decoration-brand-600"
          >
            haiminh.apollo@gmail.com
          </a>
        </p>
      </footer>
    </main>
  );
}
