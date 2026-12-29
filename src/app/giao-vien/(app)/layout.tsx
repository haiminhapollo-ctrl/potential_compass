import Link from "next/link";
import { requireTeacher } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { SunStar } from "@/components/ui/Motifs";
import { TeacherLogoutButton } from "./TeacherLogoutButton";
import { TeacherNav } from "./TeacherNav";

export default async function TeacherAppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireTeacher();
  const repo = getRepository();
  const school = session.schoolId ? await repo.getSchool(session.schoolId) : null;

  return (
    <div className="min-h-dvh">
      <header className="border-b border-border-passive bg-surface-card">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex min-w-0 flex-1 basis-60 items-center gap-3">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded border border-brand-800 bg-brand-600 text-white"
                aria-hidden="true"
              >
                <SunStar className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink-900">
                  Potential Compass
                  <span className="hidden sm:inline"> · </span>
                  <span className="block sm:inline">Giáo viên / Quản trị</span>
                </p>
                {school && <p className="truncate text-xs text-ink-500">{school.name}</p>}
              </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <Link
                href="/giao-vien/doi-mat-khau"
                className="focus-ring inline-flex min-h-[44px] items-center rounded px-3 text-xs font-semibold text-brand-600 hover:bg-surface-sunken"
              >
                Đổi mật khẩu
              </Link>
              <TeacherLogoutButton />
            </div>
          </div>

          <div className="mt-3 border-t border-border-passive pt-3">
            <TeacherNav isAdmin={session.role === "admin"} />
          </div>
        </div>
      </header>

      <main id="noi-dung" className="mx-auto max-w-6xl px-4 py-6">
        {children}
      </main>
    </div>
  );
}
