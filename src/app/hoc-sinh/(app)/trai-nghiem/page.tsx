import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { todayISOVN } from "@/lib/date";
import { Card } from "@/components/ui/Card";
import { computeTwoAxisProfile } from "@/lib/work-samples/bayesian-profile";
import { isWorkSamplesEnabled } from "@/lib/work-samples/feature-flag";
import {
  loadActiveExplorationTasks,
  loadPublicActiveExplorationTasks,
  loadUserTaskAttempts,
} from "@/lib/work-samples/loader";
import { rankNextExplorationTasks } from "@/lib/work-samples/task-bandit";
import { WorkSampleHubClient } from "./WorkSampleHubClient";

export const dynamic = "force-dynamic";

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

  const repo = getRepository();
  const [student, tasks, fullTasks, attempts, questions, responses] = await Promise.all([
    repo.getStudent(session.id),
    loadPublicActiveExplorationTasks(),
    loadActiveExplorationTasks(),
    loadUserTaskAttempts(session.id),
    repo.listSurveyQuestions(),
    repo.listResponsesByStudent(session.id),
  ]);

  if (!student) {
    redirect("/hoc-sinh/dang-nhap?error=notfound");
  }

  // Chi truyen thong tin trang thai toi thieu (khong lo calibrationResults / modelAnswer)
  const completedAttempts = attempts.filter((a) => a.status === "completed");
  const completedTaskKeys = completedAttempts.map((a) => `${a.taskId}@v${a.taskVersion}`);
  const completedTaskIds = new Set(completedAttempts.map((a) => a.taskId));
  const lastCompletedTask = completedAttempts[0]
    ? fullTasks.find((t) => t.id === completedAttempts[0]!.taskId) ?? null
    : null;

  const twoAxisProfile = computeTwoAxisProfile({
    questions,
    responses,
    tasks: fullTasks,
    attempts,
  });

  const ranked = rankNextExplorationTasks({
    twoAxisProfile,
    availableTasks: tasks,
    completedTaskIds,
    currentDomainCode: lastCompletedTask?.domainCode ?? null,
    seedKey: `${student.id}:${todayISOVN()}:${completedTaskIds.size}`,
  });

  const topRec = ranked[0]
    ? {
        taskId: ranked[0].task.id,
        policy: ranked[0].policy,
        propensity: ranked[0].propensity,
        expectedInfoGainBits: ranked[0].expectedInfoGainBits,
        reasonLabel: ranked[0].reasonLabel,
      }
    : null;

  return (
    <div className="space-y-5">
      {abandoned === "1" && (
        <Card className="bg-brand-50 p-4">
          <p className="text-sm font-semibold leading-relaxed text-brand-800">
            Đã ghi nhận lượt dừng bài. Không sao cả — nhận ra lúc nào mình bận hoặc chưa hợp một kiểu việc cũng giúp hồ sơ trung thực hơn!
          </p>
        </Card>
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-700">
          Mô phỏng công việc thực tế · Không chấm điểm thi
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink-900">
          Trải nghiệm nghề sâu
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-500">
          Thử làm một phần việc có độ khó thật của nghề trong 10–12 phút trên điện thoại để biết kiểu việc nào tạo năng lượng hay gây mệt cho em.
        </p>
      </div>

      <WorkSampleHubClient
        studentCode={student.studentCode}
        tasks={tasks}
        completedTaskKeys={completedTaskKeys}
        topRecommendation={topRec}
      />
    </div>
  );
}
