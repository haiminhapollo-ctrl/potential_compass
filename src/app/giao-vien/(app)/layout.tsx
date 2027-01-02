import Link from "next/link";
import { requireTeacher } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { BrandLogo } from "@/components/ui/Motifs";
import { TeacherLogoutButton } from "./TeacherLogoutButton";
import { TeacherNav } from "./TeacherNav";

export default async function TeacherAppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireTeacher();
  const repo = getRepository();
  const school = session.schoolId ? await repo.getSchool(session.schoolId) : null;

  return (
    <div className="min-h-dvh bg-[#F5F5F7]">
      <header className="apple-navbar">
        <div className="mx-auto max-w-6xl px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
            <div className="flex min-w-0 flex-1 basis-60 items-center gap-3">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center"
                aria-hidden="true"
              >
                <BrandLogo className="h-9 w-9" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-tight text-[#1D1D1F]">
                  Potential Compass
                  <span className="hidden text-[#6E6E73] sm:inline"> · </span>
                  <span className="block font-normal text-[#6E6E73] sm:inline">Giáo viên / Quản trị</span>
                </p>
                {school && <p className="truncate text-xs text-[#6E6E73]">{school.name}</p>}
              </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <Link
                href="/giao-vien/doi-mat-khau"
                className="focus-ring inline-flex min-h-[38px] items-center rounded-full px-4 py-1.5 text-xs font-normal text-[#1D1D1F] transition-colors duration-200 hover:text-[#0071E3]"
              >
                Đổi mật khẩu
              </Link>
              <TeacherLogoutButton />
            </div>
          </div>

          <div className="mt-3 border-t border-[#D2D2D7]/60 pt-3">
            <TeacherNav isAdmin={session.role === "admin"} />
          </div>
        </div>
      </header>

      <main id="noi-dung" className="mx-auto max-w-6xl px-5 py-8 sm:px-6 md:py-12">
        {children}
      </main>
    </div>
  );
}
