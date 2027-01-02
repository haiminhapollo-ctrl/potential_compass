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
import type { DomainCode } from "@/lib/types";
import type { DomainEvidenceSummary } from "@/lib/work-samples/types";
import { getWorkstationSpec } from "@/lib/work-samples/workstations";

type LocalTaskState = "none" | "draft" | "pending_sync" | "debrief_cached";

export interface WorkSampleHubRecommendation {
  taskId: string;
  policy: string;
  propensity: number;
  expectedInfoGainBits: number;
  reasonLabel: string;
}

function evidenceBadgeClass(status: DomainEvidenceSummary["status"]): string {
  switch (status) {
    case "confirmed_positive":
      return "border-status-success bg-status-success-wash text-status-success-deep";
    case "confirmed_negative":
      return "border-border-passive bg-surface-sunken text-ink-600";
    case "conflicting":
      return "border-status-warning bg-status-warning-wash text-status-warning";
    case "weak_single":
      return "border-brand-600/40 bg-brand-50 text-brand-800";
    default:
      return "border-border-passive bg-surface-page text-ink-500";
  }
}

export function WorkSampleHubClient({
  studentCode,
  tasks,
  completedTaskKeys,
  topRecommendation = null,
  evidenceLedger,
}: {
  studentCode: string;
  tasks: PublicExplorationTask[];
  completedTaskKeys: string[];
  topRecommendation?: WorkSampleHubRecommendation | null;
  evidenceLedger: Record<DomainCode, DomainEvidenceSummary>;
}) {
  const normalizedCode = normalizeWorkSampleStudentCode(studentCode);
  const [localStateByTask, setLocalStateByTask] = useState<Record<string, LocalTaskState>>({});
  const [selectedDeepDomain, setSelectedDeepDomain] = useState<DomainCode | "ALL">("ALL");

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
  const quickTasks = tasks.filter((t) => t.format !== "deep");
  const deepTasks = tasks.filter((t) => t.format === "deep");
  const activeDeepByDomain = new Map(deepTasks.map((t) => [t.domainCode, t]));
  const deepCountByDomain = new Map<DomainCode, number>();
  for (const t of deepTasks) {
    deepCountByDomain.set(t.domainCode, (deepCountByDomain.get(t.domainCode) ?? 0) + 1);
  }

  const isTaskRec = (task: PublicExplorationTask, serverDone: boolean, localState: LocalTaskState) =>
    Boolean(topRecommendation) &&
    topRecommendation?.taskId === task.id &&
    !serverDone &&
    localState !== "pending_sync" &&
    localState !== "debrief_cached";

  const recHref = (task: PublicExplorationTask, rec: boolean) =>
    rec && topRecommendation
      ? `/hoc-sinh/trai-nghiem/${task.id}?policy=${encodeURIComponent(
          topRecommendation.policy
        )}&propensity=${topRecommendation.propensity.toFixed(4)}`
      : `/hoc-sinh/trai-nghiem/${task.id}`;

  const orderedQuick = topRecommendation
    ? [
        ...quickTasks.filter((t) => t.id === topRecommendation.taskId),
        ...quickTasks.filter((t) => t.id !== topRecommendation.taskId),
      ]
    : quickTasks;

  const filteredDeep =
    selectedDeepDomain === "ALL"
      ? deepTasks
      : deepTasks.filter((t) => t.domainCode === selectedDeepDomain);

  const orderedDeep = topRecommendation
    ? [
        ...filteredDeep.filter((t) => t.id === topRecommendation.taskId),
        ...filteredDeep.filter((t) => t.id !== topRecommendation.taskId),
      ]
    : filteredDeep;

  return (
    <div className="space-y-10">
      {/* 1) Thu nhanh: dilemma & spot_flaw (3-4 phut, phan hoi tuc thi) */}
      <section className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
            Thử nhanh · 3 phút / bài · Phản hồi tức thì
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#1D1D1F] md:text-2xl">
            Tình huống đánh đổi &amp; bắt lỗi ({quickTasks.length} bài)
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#6E6E73]">
            Mỗi nhóm có 2 kiểu bài ngắn khác nhau để em thử nhanh trước khi quyết định làm bài sâu.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {orderedQuick.map((task) => {
            const domain = DOMAINS.find((d) => d.code === task.domainCode);
            const serverDone = completedSet.has(`${task.id}@v${task.version}`);
            const localState = localStateByTask[task.id] ?? "none";
            const kindLabel = task.format === "dilemma" ? "Đánh đổi" : "Bắt lỗi";
            const recommended = isTaskRec(task, serverDone, localState);

            return (
              <Card
                key={`${task.id}_v${task.version}`}
                className={`flex flex-col justify-between gap-4 p-6 ${recommended ? "border-[#1E3A5F] ring-1 ring-[#1E3A5F]/20" : ""}`}
              >
                <div className="space-y-3">
                  {recommended && topRecommendation && (
                    <div className="inline-flex rounded-full bg-[#1E3A5F] px-3 py-1 text-xs font-medium text-white">
                      {topRecommendation.reasonLabel}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {domain && (
                      <Badge colorHex={domain.colorHex}>
                        {domain.icon} {domain.name}
                      </Badge>
                    )}
                    <span className="rounded-full border border-[#D2D2D7]/80 bg-[#F5F5F7] px-2.5 py-0.5 text-xs font-medium text-[#6E6E73]">
                      {kindLabel}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold leading-snug tracking-tight text-[#1D1D1F]">{task.title}</h3>
                  <p className="text-sm leading-relaxed text-[#6E6E73]">{task.coreFriction}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="text-xs font-medium text-[#6E6E73]">
                    {localState === "pending_sync"
                      ? "Đang chờ gửi"
                      : serverDone
                        ? "Đã thử"
                        : "Chưa thử"}
                  </span>
                  <LinkButton
                    href={recHref(task, recommended)}
                    variant={serverDone ? "secondary" : "primary"}
                    className="min-h-[38px] px-4 py-1.5 text-xs"
                  >
                    {serverDone ? "Làm lại" : "Thử ngay →"}
                  </LinkButton>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 2) Ca thuc tap chuyen sau: Workstation v3.2 (18-20 phut + bo loc theo nhom nghe) */}
      <section className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
            Ca thực tập chuyên sâu · 18–20 phút · Bàn thao tác thực tế + Giải mã nghề
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#1D1D1F] md:text-2xl">
            Ngân hàng mô phỏng nghề nghiệp ({deepTasks.length} ca · {activeDeepByDomain.size}/{DOMAINS.length} nhóm)
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#6E6E73]">
            Chọn nhóm nghề muốn thử bên dưới. Mỗi ca có bàn thao tác chạm riêng, biến cố giữa ca và bản đồ rẽ nhánh nghề lân cận.
          </p>
        </div>

        {/* Bo loc nhom nghe (cham >= 40px, gon tren man hinh 6 inch) */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc ca thực tập theo nhóm nghề">
          <button
            type="button"
            role="tab"
            aria-selected={selectedDeepDomain === "ALL"}
            onClick={() => setSelectedDeepDomain("ALL")}
            className={`focus-ring min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              selectedDeepDomain === "ALL"
                ? "border-[#1D1D1F] bg-[#1D1D1F] text-white"
                : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
            }`}
          >
            Tất cả ({deepTasks.length})
          </button>
          {DOMAINS.map((d) => {
            const count = deepCountByDomain.get(d.code) ?? 0;
            if (count === 0) return null;
            const active = selectedDeepDomain === d.code;
            return (
              <button
                key={d.code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedDeepDomain(d.code)}
                className={`focus-ring min-h-[40px] rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "border-[#1E3A5F] bg-[#1E3A5F] text-white"
                    : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
                }`}
              >
                {d.icon} {d.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          {orderedDeep.map((task) => {
            const domain = DOMAINS.find((d) => d.code === task.domainCode);
            const workstation = getWorkstationSpec(task.id);
            const serverDone = completedSet.has(`${task.id}@v${task.version}`);
            const localState = localStateByTask[task.id] ?? "none";
            const recommended = isTaskRec(task, serverDone, localState);

            let statusLabel = "Chưa thử";
            let statusClass = "bg-[#F5F5F7] text-[#6E6E73] border-[#D2D2D7]/80";
            let ctaLabel = "Vào ca thực tập";

            if (localState === "pending_sync") {
              statusLabel = "Đã lưu trên máy — chưa gửi";
              statusClass = "bg-status-warning-wash text-status-warning border-status-warning/40";
              ctaLabel = "Xem phiếu & giải mã";
            } else if (serverDone || localState === "debrief_cached") {
              statusLabel =
                localState === "debrief_cached" ? "Đã nộp · Có đối chiếu offline" : "Đã nộp bài";
              statusClass = "bg-status-success-wash text-status-success-deep border-status-success/40";
              ctaLabel = "Xem phiếu & giải mã";
            } else if (localState === "draft") {
              statusLabel = "Đang làm dở trên máy";
              statusClass = "bg-status-warning-wash text-status-warning border-status-warning/40";
              ctaLabel = "Làm tiếp ca thực tập";
            }

            return (
              <Card
                key={`${task.id}_v${task.version}`}
                className={`space-y-4 rounded-3xl p-6 md:p-8 ${recommended ? "border-[#1E3A5F] ring-1 ring-[#1E3A5F]/20" : ""}`}
              >
                {recommended && topRecommendation && (
                  <div className="inline-flex rounded-full bg-[#1E3A5F] px-3.5 py-1 text-xs font-medium text-white">
                    {topRecommendation.reasonLabel}
                  </div>
                )}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {domain && (
                      <Badge colorHex={domain.colorHex}>
                        {domain.icon} {domain.name}
                      </Badge>
                    )}
                    {workstation && (
                      <span className="rounded-full border border-[#1E3A5F]/30 bg-[#1E3A5F]/[0.06] px-2.5 py-0.5 text-xs font-semibold text-[#1E3A5F]">
                        {workstation.rhythmLabel}
                      </span>
                    )}
                    {workstation?.cardBadge && (
                      <span className="rounded-full border border-[#92400E]/30 bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
                        {workstation.cardBadge}
                      </span>
                    )}
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusClass}`}>
                    {statusLabel}
                  </span>
                </div>

                <div>
                  <CardTitle>{task.title}</CardTitle>
                  <p className="nums mt-1.5 text-xs font-medium text-[#6E6E73]">
                    {workstation ? `${workstation.roleTitle} · ` : ""}
                    ~{workstation?.shiftMinutes ?? task.estimatedMinutes} phút ·{" "}
                    {task.track === "academic_only"
                      ? "Lộ trình bắt buộc THPT + CĐ/ĐH"
                      : "Có cả hệ nghề 9+ & THPT"}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-[#1D1D1F]">{task.coreFriction}</p>

                <LinkButton
                  href={recHref(task, recommended)}
                  variant={serverDone ? "secondary" : "primary"}
                  className="w-full"
                >
                  {ctaLabel} →
                </LinkButton>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3) Ban do bang chung 8 nhom */}
      <Card className="space-y-4 rounded-3xl">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
            Bản đồ 8 nhóm lĩnh vực
          </p>
          <CardTitle className="mt-1">Mức độ kiểm chứng trải nghiệm</CardTitle>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6E6E73]">
            Chỉ nhóm có từ 2 nguồn trải nghiệm khác nhau (đánh đổi / bắt lỗi / so sánh cặp / bài sâu) đồng thuận cùng chiều mới điều chỉnh điểm hồ sơ.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {DOMAINS.map((d) => {
            const ev = evidenceLedger[d.code];
            return (
              <div
                key={d.code}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7] px-4 py-3"
              >
                <span className="min-w-0 truncate text-sm font-medium text-[#1D1D1F]">
                  {d.icon} {d.name}
                </span>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${evidenceBadgeClass(
                    ev.status
                  )}`}
                >
                  {ev.label}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
