import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { todayISOVN } from "@/lib/date";
import { Card } from "@/components/ui/Card";
import { computeTwoAxisProfile } from "@/lib/work-samples/bayesian-profile";
import {
  evaluateDomainEvidence,
  selectPendingPairwisePrompt,
} from "@/lib/work-samples/attitude-engine";
import { isWorkSamplesEnabled } from "@/lib/work-samples/feature-flag";
import {
  loadActiveExplorationTasks,
  loadPublicActiveExplorationTasks,
  loadUserPairwiseComparisons,
  loadUserTaskAttempts,
} from "@/lib/work-samples/loader";
import { rankNextExplorationTasks } from "@/lib/work-samples/task-bandit";
import { PairwiseTradeoffCard } from "./PairwiseTradeoffCard";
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
  const [student, tasks, fullTasks, attempts, questions, responses, pairwiseComparisons] =
    await Promise.all([
      repo.getStudent(session.id),
      loadPublicActiveExplorationTasks(),
      loadActiveExplorationTasks(),
      loadUserTaskAttempts(session.id),
      repo.listSurveyQuestions(),
      repo.listResponsesByStudent(session.id),
      loadUserPairwiseComparisons(session.id),
    ]);

  if (!student) {
    redirect("/hoc-sinh/dang-nhap?error=notfound");
  }

  const evidenceLedger = evaluateDomainEvidence({
    tasks,
    attempts,
    pairwiseComparisons,
  });

  const pendingPairwise = selectPendingPairwisePrompt({
    tasks,
    attempts,
    pairwiseComparisons,
  });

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
            Đã ghi nhận lượt dừng bài. Không sao cả — phân biệt rõ lúc mình bận, đề khó hiểu hay chưa hợp kiểu việc giúp hồ sơ trung thực hơn!
          </p>
        </Card>
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-700">
          Mô phỏng công việc thực tế · Không chấm điểm thi
        </p>
        <h1 className="mt-1 font-serif text-2xl font-semibold tracking-[-0.02em] text-ink-900">
          Trải nghiệm nghề thực tế
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-500">
          Thử nhanh các tình huống đánh đổi 3 phút hoặc làm sâu 10–12 phút. Một lần thử chỉ là tín hiệu ban đầu — hệ thống chỉ cập nhật điểm khi có lặp lại qua nhiều định dạng.
        </p>
      </div>

      <nav aria-label="Điều hướng nhanh" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Link
          href="/hoc-sinh/ho-so"
          className="focus-ring flex min-h-[44px] items-center justify-between rounded border border-border-interactive bg-surface-card px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-surface-sunken"
        >
          <span>Hồ sơ sở thích</span>
          <span className="text-brand-600" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/tong-ket-tuan"
          className="focus-ring flex min-h-[44px] items-center justify-between rounded border border-border-interactive bg-surface-card px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-surface-sunken"
        >
          <span>Tổng kết tuần</span>
          <span className="text-brand-600" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/bang-xep-hang"
          className="focus-ring flex min-h-[44px] items-center justify-between rounded border border-border-interactive bg-surface-card px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-surface-sunken"
        >
          <span>Bảng xếp hạng lớp</span>
          <span className="text-brand-600" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/hoat-dong"
          className="focus-ring flex min-h-[44px] items-center justify-between rounded border border-border-passive bg-surface-sunken px-3.5 py-2 text-sm font-medium text-ink-700 hover:bg-surface-card"
        >
          <span>Lịch sử hoạt động cũ (lưu trữ)</span>
          <span className="text-ink-500" aria-hidden="true">→</span>
        </Link>
      </nav>

      {pendingPairwise && (
        <PairwiseTradeoffCard
          studentCode={student.studentCode}
          prompt={pendingPairwise}
        />
      )}

      <WorkSampleHubClient
        studentCode={student.studentCode}
        tasks={tasks}
        completedTaskKeys={completedTaskKeys}
        topRecommendation={topRec}
        evidenceLedger={evidenceLedger}
      />
    </div>
  );
}
