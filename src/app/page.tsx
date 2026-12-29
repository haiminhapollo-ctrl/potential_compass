import Link from "next/link";
import { LinkButton } from "@/components/ui/Button";
import { BrocadeRule, SunStar } from "@/components/ui/Motifs";

export default function HomePage() {
  return (
    <main
      id="noi-dung"
      className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10 sm:px-5"
    >
      <header className="space-y-4">
        <div className="flex items-center gap-3">
          <span
            className="grid h-12 w-12 shrink-0 place-items-center rounded border border-brand-800 bg-brand-600 text-white"
            aria-hidden="true"
          >
            <SunStar className="h-8 w-8" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-semibold leading-[1.3] text-ink-900">
              Potential Compass
            </h1>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
              Hướng nghiệp học sinh lớp 8–9 vùng cao
            </p>
          </div>
        </div>

        {/* Single ultra-thin monochrome heritage brocade rule strictly on landing/home header */}
        <BrocadeRule />

        <p className="text-base leading-[1.65] text-ink-700">
          Giúp học sinh lớp 8, lớp 9 biết mình hợp với nhóm nghề nào, và nghề đó học được ngay sau
          lớp 9 hay cần học tiếp THPT.
        </p>

        <ol className="space-y-2 border-l-2 border-border-passive pl-4 text-sm leading-[1.6] text-ink-600">
          <li>
            <span className="nums font-semibold text-brand-600">1.</span> Mỗi học kỳ trả lời vài câu
            hỏi tình huống theo bài Công nghệ trên lớp.
          </li>
          <li>
            <span className="nums font-semibold text-brand-600">2.</span> Mỗi ngày làm một việc nhỏ
            3–5 phút: thử tay như thợ điện, kỹ thuật viên nông nghiệp, thợ xây...
          </li>
          <li>
            <span className="nums font-semibold text-brand-600">3.</span> Xem nhóm nghề em hứng thú
            và đường học lên nghề đó. Thầy cô dùng kết quả để trao đổi cùng gia đình.
          </li>
        </ol>
      </header>

      <div className="space-y-3">
        <section className="panel p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand-600">
            Dành cho học sinh
          </p>
          <h2 className="mt-1.5 font-serif text-xl font-semibold leading-[1.3] text-ink-900">
            Mỗi ngày 3–5 phút, hiểu thêm về chính em
          </h2>
          <p className="mt-1.5 text-sm leading-[1.6] text-ink-500">
            Nhập mã học sinh do thầy cô cấp. Không cần email hay mật khẩu.
          </p>
          <LinkButton href="/hoc-sinh/dang-nhap" className="mt-4 w-full">
            Vào bằng mã học sinh
          </LinkButton>
        </section>

        <Link
          href="/giao-vien/dang-nhap"
          className="focus-ring flex min-h-[48px] items-center justify-between gap-3 rounded border border-border-interactive bg-surface-card px-4 py-3 text-ink-800 hover:bg-surface-sunken"
        >
          <span>
            <span className="block text-sm font-semibold text-ink-900">Tôi là giáo viên</span>
            <span className="block text-xs text-ink-500">Quản lý lớp và theo dõi học sinh</span>
          </span>
          <span className="text-sm font-semibold text-brand-600" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </main>
  );
}
