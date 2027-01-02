import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { getDomain } from "@/lib/domains";
import {
  redactAttemptForLockedClient,
  resolveStudentDebriefStatus,
} from "@/lib/work-samples/debrief-service";
import { isWorkSamplesEnabled } from "@/lib/work-samples/feature-flag";
import {
  loadPublicActiveExplorationTasks,
  loadUserTaskAttempts,
} from "@/lib/work-samples/loader";
import { QuickTaskRunner } from "./QuickTaskRunner";
import { WorkSampleRunner } from "./WorkSampleRunner";

export const dynamic = "force-dynamic";

export default async function WorkSampleTaskPage({
  params,
  searchParams,
}: {
  params: Promise<{ taskId: string }>;
  searchParams: Promise<{ policy?: string; propensity?: string }>;
}) {
  if (!isWorkSamplesEnabled()) {
    redirect("/hoc-sinh/hoat-dong");
  }

  const [{ taskId }, sp] = await Promise.all([params, searchParams]);
  const session = await getSession();
  if (!session || session.role !== "student") {
    redirect("/hoc-sinh/dang-nhap");
  }

  const repo = getRepository();
  const [student, allPublicTasks, userAttempts] = await Promise.all([
    repo.getStudent(session.id),
    loadPublicActiveExplorationTasks(),
    loadUserTaskAttempts(session.id),
  ]);

  if (!student) {
    redirect("/hoc-sinh/dang-nhap?error=notfound");
  }

  const task = allPublicTasks.find((t) => t.id === taskId) ?? null;
  if (!task) notFound();

  const domain = getDomain(task.domainCode);

  const parsedProp = sp.propensity ? Number(sp.propensity) : NaN;
  const recPolicy =
    sp.policy && ["thompson", "ucb", "contrasting"].includes(sp.policy) ? sp.policy : null;
  const recPropensity =
    Number.isFinite(parsedProp) && parsedProp > 0 && parsedProp <= 1 ? parsedProp : null;

  if (task.format !== "deep") {
    const completedTaskIds = userAttempts
      .filter((a) => a.status === "completed")
      .map((a) => a.taskId);
    return (
      <QuickTaskRunner
        studentId={student.id}
        studentCode={student.studentCode}
        task={task}
        domainName={domain?.name ?? task.domainCode}
        domainIcon={domain?.icon ?? "🧭"}
        domainColorHex={domain?.colorHex ?? "#0071E3"}
        allTasks={allPublicTasks}
        completedTaskIds={completedTaskIds}
        recPolicy={recPolicy}
        recPropensity={recPropensity}
      />
    );
  }

  const rawCompleted =
    userAttempts.find(
      (a) => a.taskId === task.id && a.taskVersion === task.version && a.status === "completed"
    ) ?? null;

  const initialDebriefStatus = rawCompleted
    ? await resolveStudentDebriefStatus(student.id, task.id)
    : null;

  // Khi cong chua mo, xoa `calibrationResults` truoc khi gui attempt xuong client
  const safeCompleted =
    rawCompleted && !(initialDebriefStatus?.ok && initialDebriefStatus.status === "unlocked")
      ? redactAttemptForLockedClient(rawCompleted)
      : rawCompleted;

  return (
    <WorkSampleRunner
      studentId={student.id}
      studentCode={student.studentCode}
      task={task}
      domainName={domain?.name ?? task.domainCode}
      domainIcon={domain?.icon ?? "🧭"}
      domainColorHex={domain?.colorHex ?? "#0071E3"}
      allTasks={allPublicTasks}
      latestServerCompleted={safeCompleted}
      initialDebriefStatus={initialDebriefStatus}
      recPolicy={recPolicy}
      recPropensity={recPropensity}
    />
  );
}
