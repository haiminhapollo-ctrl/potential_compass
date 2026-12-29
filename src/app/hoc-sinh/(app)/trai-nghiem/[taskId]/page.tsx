import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getDomain } from "@/lib/domains";
import { isWorkSamplesEnabled } from "@/lib/work-samples/feature-flag";
import {
  loadActiveExplorationTasks,
  loadUserTaskAttempts,
} from "@/lib/work-samples/loader";
import { WorkSampleRunner } from "./WorkSampleRunner";

export default async function WorkSampleTaskPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  if (!isWorkSamplesEnabled()) {
    redirect("/hoc-sinh/hoat-dong");
  }

  const { taskId } = await params;
  const session = await getSession();
  if (!session || session.role !== "student") {
    redirect("/hoc-sinh/dang-nhap");
  }

  const [allTasks, userAttempts] = await Promise.all([
    loadActiveExplorationTasks(),
    loadUserTaskAttempts(session.id),
  ]);

  const task = allTasks.find((t) => t.id === taskId) ?? null;
  if (!task) notFound();

  const domain = getDomain(task.domainCode);
  const latestServerCompleted =
    userAttempts.find(
      (a) => a.taskId === task.id && a.taskVersion === task.version && a.status === "completed"
    ) ?? null;

  return (
    <WorkSampleRunner
      studentId={session.id}
      task={task}
      domainName={domain?.name ?? task.domainCode}
      domainIcon={domain?.icon ?? "🧭"}
      domainColorHex={domain?.colorHex ?? "#2E4A7D"}
      allTasks={allTasks}
      latestServerCompleted={latestServerCompleted}
    />
  );
}
