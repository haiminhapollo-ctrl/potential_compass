import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { BrandLogo } from "@/components/ui/Motifs";
import { LogoutButton } from "./LogoutButton";
import { StudentNav } from "./StudentNav";
import { ZaloBanner } from "@/components/student/ZaloBanner";
import { OfflineSyncBanner } from "@/components/student/OfflineSyncBanner";
import { WorkSampleOfflineSync } from "@/components/student/WorkSampleOfflineSync";
import { isWorkSamplesEnabled } from "@/lib/work-samples/feature-flag";

const SHELL = "mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-3xl";

export default async function StudentAppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "student") {
    redirect("/hoc-sinh/dang-nhap");
  }

  const repo = getRepository();
  const student = await repo.getStudent(session.id);
  if (!student) {
    redirect("/hoc-sinh/dang-nhap?error=notfound");
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#F5F5F7] pb-16">
      <ZaloBanner />
      <OfflineSyncBanner studentCode={student.studentCode} />
      {isWorkSamplesEnabled() && (
        <WorkSampleOfflineSync studentId={student.id} studentCode={student.studentCode} />
      )}

      {/* Translucent frosted Apple sticky navbar */}
      <header className="apple-navbar">
        <div className={`${SHELL} flex items-center justify-between gap-3 px-4 py-3 sm:px-5`}>
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="grid h-8 w-8 shrink-0 place-items-center"
              aria-hidden="true"
            >
              <BrandLogo className="h-8 w-8" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-[#1D1D1F]">
                Mã: <span className="nums">{student.studentCode}</span>
                {student.displayName ? ` · ${student.displayName}` : ""}
              </p>
              <p className="text-xs text-[#6E6E73]">Potential Compass</p>
            </div>
          </div>
          <LogoutButton label="Đổi mã" />
        </div>
      </header>

      <StudentNav />

      <main id="noi-dung" className={`${SHELL} flex-1 px-4 py-8 sm:px-5 md:py-10`}>
        {children}
      </main>
    </div>
  );
}
