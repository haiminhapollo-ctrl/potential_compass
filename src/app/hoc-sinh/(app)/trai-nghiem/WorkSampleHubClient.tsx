"use client";

import { useEffect, useState } from "react";
import { DOMAINS } from "@/lib/domains";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import type { PublicExplorationTask } from "@/lib/work-samples/contracts";
import {
  listPendingTaskAttempts,
  loadAttemptDraft,
  loadDebriefCache,
  normalizeWorkSampleStudentCode,
} from "@/lib/work-samples/offline-storage";

type LocalTaskState = "none" | "draft" | "pending_sync" | "debrief_cached";

export interface WorkSampleHubRecommendation {
  taskId: string;
  policy: string;
  propensity: number;
  expectedInfoGainBits: number;
  reasonLabel: string;
}

export function WorkSampleHubClient({
  studentCode,
  tasks,
  completedTaskKeys,
  topRecommendation = null,
}: {
  studentCode: string;
  tasks: PublicExplorationTask[];
  completedTaskKeys: string[];
  topRecommendation?: WorkSampleHubRecommendation | null;
}) {
  const normalizedCode = normalizeWorkSampleStudentCode(studentCode);
  const [localStateByTask, setLocalStateByTask] = useState<Record<string, LocalTaskState>>({});

  useEffect(() => {
    const pending = listPendingTaskAttempts(normalizedCode);
    const next: Record<string, LocalTaskState> = {};
    for (const t of tasks) {
      const hasPendingCompleted = pending.some(
        (a) => a.taskId === t.id && a.taskVersion === t.version && a.status === "completed"
      );
      if (hasPendingCompleted) {
        next[t.id] = "pending_sync";
        continue;
      }
      if (loadDebriefCache(normalizedCode, t.id, t.version)) {
        next[t.id] = "debrief_cached";
        continue;
      }
      const draft = loadAttemptDraft(normalizedCode, t.id, t.version);
      if (draft && Object.keys(draft.stepResponses).length > 0) {
        next[t.id] = "draft";
      } else {
        next[t.id] = "none";
      }
    }
    setLocalStateByTask(next);
  }, [normalizedCode, tasks]);

  const completedSet = new Set(completedTaskKeys);
  const activeByDomain = new Map(tasks.map((t) => [t.domainCode, t]));
  const orderedTasks = topRecommendation
    ? [
        ...tasks.filter((t) => t.id === topRecommendation.taskId),
        ...tasks.filter((t) => t.id !== topRecommendation.taskId),
      ]
    : tasks;

  return (
    <div className="space-y-5">
      {orderedTasks.map((task) => {
        const domain = DOMAINS.find((d) => d.code === task.domainCode);
        const serverDone = completedSet.has(`${task.id}@v${task.version}`);
        const localState = localStateByTask[task.id] ?? "none";
        const isRecommended =
          Boolean(topRecommendation) &&
          topRecommendation?.taskId === task.id &&
          !serverDone &&
          localState !== "pending_sync" &&
          localState !== "debrief_cached";
        const ctaHref = isRecommended && topRecommendation
          ? `/hoc-sinh/trai-nghiem/${task.id}?policy=${encodeURIComponent(
              topRecommendation.policy
            )}&propensity=${topRecommendation.propensity.toFixed(4)}`
          : `/hoc-sinh/trai-nghiem/${task.id}`;

        let statusLabel = "Chưa thử";
        let statusClass = "bg-surface-sunken text-ink-600 border-border-passive";
        let ctaLabel = "Bắt đầu làm thử";

        if (localState === "pending_sync") {
          statusLabel = "Đã lưu trên máy — chưa gửi";
          statusClass = "bg-status-warning-wash text-status-warning border-status-warning";
          ctaLabel = "Xem phiếu cảnh báo";
        } else if (serverDone || localState === "debrief_cached") {
          statusLabel =
            localState === "debrief_cached" ? "Đã nộp · Có đối chiếu offline" : "Đã nộp bài";
          statusClass = "bg-status-success-wash text-status-success-deep border-status-success";
          ctaLabel = "Xem phiếu & đối chiếu";
        } else if (localState === "draft") {
          statusLabel = "Đang làm dở trên máy";
          statusClass = "bg-status-warning-wash text-status-warning border-status-warning";
          ctaLabel = "Làm tiếp bản nháp";
        }

        return (
          <Card
            key={`${task.id}_v${task.version}`}
            className={`space-y-4 p-5 ${isRecommended ? "border-brand-700" : ""}`}
          >
            {isRecommended && topRecommendation && (
              <div className="rounded border border-brand-600 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">
                {topRecommendation.reasonLabel}
              </div>
            )}
            <div className="flex flex-wrap items-start justify-between gap-2">
              {domain && (
                <Badge colorHex={domain.colorHex}>
                  {domain.icon} {domain.name}
                </Badge>
              )}
              <span className={`rounded border px-2.5 py-1 text-xs font-semibold ${statusClass}`}>
                {statusLabel}
              </span>
            </div>

            <div>
              <CardTitle>{task.title}</CardTitle>
              <p className="nums mt-1 text-xs font-semibold text-ink-500">
                {task.steps.length} bước thực hành · ~{task.estimatedMinutes} phút ·{" "}
                {task.track === "academic_only"
                  ? "Lộ trình bắt buộc THPT + CĐ/ĐH"
                  : "Có cả hệ nghề 9+ & THPT"}
              </p>
            </div>

            <div className="rounded border border-border-passive bg-surface-page p-3.5">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
                Phần việc thực tế em sẽ thử
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-800">{task.coreFriction}</p>
            </div>

            <ol className="space-y-1.5 text-sm font-medium text-ink-700">
              {task.steps.map((s) => (
                <li key={s.id} className="flex items-start gap-2">
                  <span className="nums mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800">
                    {s.order}
                  </span>
                  <span>{s.title}</span>
                </li>
              ))}
            </ol>

            <LinkButton
              href={ctaHref}
              variant="primary"
              className="w-full"
            >
              {ctaLabel} →
            </LinkButton>
          </Card>
        );
      })}

      {/* Ban do 8 nhom linh vuc */}
      <Card className="space-y-3 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">
            Bản đồ 8 nhóm nghề thực tế
          </p>
          <CardTitle className="mt-0.5">
            Tiến độ mở bài mô phỏng ({activeByDomain.size}/{DOMAINS.length})
          </CardTitle>
          <p className="mt-1 text-sm text-ink-600">
            {activeByDomain.size >= DOMAINS.length
              ? "Đã mở đủ cả 8 nhóm lĩnh vực nghề nghiệp."
              : `Hiện đã mở ${activeByDomain.size}/${DOMAINS.length} nhóm lĩnh vực; ${DOMAINS.length - activeByDomain.size} nhóm còn lại sẽ mở sau khi hoàn thiện nội dung.`}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DOMAINS.map((d) => {
            const activeTask = activeByDomain.get(d.code);
            return (
              <div
                key={d.code}
                className={`flex items-center justify-between gap-2 rounded border p-3 ${
                  activeTask
                    ? "border-brand-600 bg-brand-50"
                    : "border-border-passive bg-surface-page opacity-80"
                }`}
              >
                <span className="min-w-0 truncate text-sm font-semibold text-ink-900">
                  {d.icon} {d.name}
                </span>
                <span
                  className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${
                    activeTask ? "bg-brand-600 text-white" : "bg-surface-sunken text-ink-500"
                  }`}
                >
                  {activeTask ? "Đang mở" : "Sắp mở"}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
