import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { Card } from "@/components/ui/Card";
import { isWorkSamplesEnabled } from "@/lib/work-samples/feature-flag";
import {
  loadActiveExplorationTasks,
  loadUserTaskAttempts,
} from "@/lib/work-samples/loader";
import { WorkSampleHubClient } from "./WorkSampleHubClient";

export default async function WorkSamplesHubPage({
  searchParams,
}: {
  searchParams: Promise<{ abandoned?: string }>;
}) {
  if (!isWorkSamplesEnabled()) {
    redirect("/hoc-sinh/hoat-dong");
  }

  const { abandoned } = await searchParams;
  const session = await getSession();
  if (!session || session.role !== "student") {
    redirect("/hoc-sinh/dang-nhap");
  }

  const [tasks, attempts] = await Promise.all([
    loadActiveExplorationTasks(),
    loadUserTaskAttempts(session.id),
  ]);

  return (
    <div className="space-y-5">
      {abandoned === "1" && (
        <Card className="animate-clay-rise bg-brand-50 p-4">
          <p className="pretty text-sm font-semibold leading-relaxed text-brand-800">
            Đã ghi nhận lượt dừng bài. Không sao cả — nhận ra lúc nào mình bận hoặc chưa hợp một kiểu việc cũng giúp hồ sơ trung thực hơn!
          </p>
        </Card>
      )}

      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-brand-700">
          Mô phỏng công việc thực tế · Không chấm điểm thi
        </p>
        <h1 className="balance mt-1 text-2xl font-extrabold tracking-[-0.025em] text-ink-900">
          Trải nghiệm nghề sâu
        </h1>
        <p className="pretty mt-1 text-sm font-medium leading-relaxed text-ink-500">
          Thử làm một phần việc có độ khó thật của nghề trong 10–12 phút trên điện thoại để biết kiểu việc nào tạo năng lượng hay gây mệt cho em.
        </p>
      </div>

      <WorkSampleHubClient
        studentId={session.id}
        tasks={tasks}
        serverAttempts={attempts}
      />
    </div>
  );
}
