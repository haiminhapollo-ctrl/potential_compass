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
    <div className="space-y-8">
      {abandoned === "1" && (
        <Card className="p-5">
          <p className="text-sm font-medium leading-relaxed text-[#1D1D1F]">
            Đã ghi nhận lượt dừng bài. Không sao cả — phân biệt rõ lúc mình bận, đề khó hiểu hay chưa hợp kiểu việc giúp hồ sơ trung thực hơn!
          </p>
        </Card>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
          Mô phỏng công việc thực tế · Không chấm điểm thi
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F] md:text-4xl">
          Trải nghiệm nghề thực tế
        </h1>
        <p className="text-base leading-relaxed text-[#6E6E73]">
          Thử nhanh các tình huống đánh đổi 3 phút hoặc làm sâu 10–12 phút. Một lần thử chỉ là tín hiệu ban đầu — hệ thống chỉ cập nhật điểm khi có lặp lại qua nhiều định dạng.
        </p>
      </div>

      <nav aria-label="Điều hướng nhanh" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          href="/hoc-sinh/ho-so"
          className="focus-ring flex min-h-[48px] items-center justify-between rounded-2xl border border-[#D2D2D7]/60 bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#1D1D1F] transition-all duration-200 hover:border-[#0071E3] hover:text-[#0071E3]"
        >
          <span>Hồ sơ sở thích</span>
          <span className="text-[#0071E3]" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/tong-ket-tuan"
          className="focus-ring flex min-h-[48px] items-center justify-between rounded-2xl border border-[#D2D2D7]/60 bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#1D1D1F] transition-all duration-200 hover:border-[#0071E3] hover:text-[#0071E3]"
        >
          <span>Tổng kết tuần</span>
          <span className="text-[#0071E3]" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/bang-xep-hang"
          className="focus-ring flex min-h-[48px] items-center justify-between rounded-2xl border border-[#D2D2D7]/60 bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#1D1D1F] transition-all duration-200 hover:border-[#0071E3] hover:text-[#0071E3]"
        >
          <span>Bảng xếp hạng lớp</span>
          <span className="text-[#0071E3]" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/hoat-dong"
          className="focus-ring flex min-h-[48px] items-center justify-between rounded-2xl border border-[#D2D2D7]/60 bg-[#FFFFFF] px-5 py-3 text-sm font-normal text-[#6E6E73] transition-all duration-200 hover:border-[#1D1D1F]/40 hover:text-[#1D1D1F]"
        >
          <span>Lịch sử hoạt động cũ (lưu trữ)</span>
          <span className="text-[#6E6E73]" aria-hidden="true">→</span>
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
