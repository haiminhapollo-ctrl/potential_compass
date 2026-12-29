"use client";

import { useState } from "react";
import Link from "next/link";
import { getDomain } from "@/lib/domains";
import { Badge } from "@/components/ui/Badge";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import type {
  DebriefComparisonPayload,
  DebriefStatusResponse,
  PublicExplorationTask,
} from "@/lib/work-samples/contracts";
import { recommendContrastingTasks } from "@/lib/work-samples/engine";
import type { TaskAttempt } from "@/lib/work-samples/types";
import { WorkSampleDebriefView } from "./WorkSampleDebriefView";

function formatStepChoice(
  task: PublicExplorationTask,
  stepId: string,
  value: unknown
): string {
  const step = task.steps.find((s) => s.id === stepId);
  if (value === null || value === undefined || value === "") return "Chưa ghi";
  if (step?.options && typeof value === "string") {
    return step.options.find((o) => o.id === value)?.label ?? value;
  }
  return String(value);
}

export function WorkSamplePostTask({
  studentCode,
  task,
  attempt,
  allTasks,
  queuedOffline,
  initialDebriefStatus,
}: {
  studentCode: string;
  task: PublicExplorationTask;
  attempt: TaskAttempt;
  allTasks: PublicExplorationTask[];
  queuedOffline: boolean;
  initialDebriefStatus: DebriefStatusResponse | null;
}) {
  const [copiedAlert, setCopiedAlert] = useState(false);
  const [copiedParent, setCopiedParent] = useState(false);
  const [loadedDebrief, setLoadedDebrief] = useState<DebriefComparisonPayload | null>(
    initialDebriefStatus?.ok && initialDebriefStatus.status === "unlocked"
      ? initialDebriefStatus.debrief
      : null
  );

  const isOfflinePending = queuedOffline || attempt.syncedAt === null;
  const frictionTolerance = attempt.reflection?.frictionTolerance ?? 3;
  const lowTolerance = frictionTolerance <= 2;
  const contrastingActiveTasks = recommendContrastingTasks(
    task.domainCode,
    allTasks,
    new Set([task.id])
  );

  // Dung truc tiep "Phieu canh bao sat lo gui Truong ban" phia client tu TaskAttempt cuc bo
  const isRainLog = task.id === "task_khoa_hoc_rain_log";
  const faultyDayLabel = formatStepChoice(
    task,
    "step_1_faulty_day",
    attempt.stepResponses["step_1_faulty_day"]
  );
  const totalRainRaw = attempt.stepResponses["step_2_cumulative_threshold"];
  const totalRainLabel =
    totalRainRaw !== null && totalRainRaw !== undefined && totalRainRaw !== ""
      ? `${totalRainRaw} mm`
      : "Chưa ghi";
  const decisionLabel = formatStepChoice(
    task,
    "step_3_tradeoff_sjt",
    attempt.stepResponses["step_3_tradeoff_sjt"]
  );
  const alertMessage = String(attempt.stepResponses["step_4_alert_msg"] ?? "").trim();

  const alertCardText = [
    `PHIẾU CẢNH BÁO SẠT LỞ GỬI TRƯỞNG BẢN`,
    `Mã học sinh: ${studentCode}`,
    `- Ngày nghi máy đo mưa lỗi: ${faultyDayLabel}`,
    `- Tổng lượng mưa 3 ngày (N5–N7): ${totalRainLabel}`,
    `- Hướng xử lý chọn: ${decisionLabel}`,
    `- Nội dung tin báo: ${alertMessage || "(Chưa viết)"}`,
  ].join("\n");

  async function handleCopyAlert() {
    try {
      await navigator.clipboard.writeText(alertCardText);
      setCopiedAlert(true);
      setTimeout(() => setCopiedAlert(false), 3000);
    } catch {
      setCopiedAlert(false);
    }
  }

  async function handleCopyParentSnippet() {
    try {
      await navigator.clipboard.writeText(task.postTaskLoop.parentSummarySnippet);
      setCopiedParent(true);
      setTimeout(() => setCopiedParent(false), 3000);
    } catch {
      setCopiedParent(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Bang-ron canh bao bat buoc khi chua dong bo len server: #92400E tren #FEF3C7 */}
      {isOfflinePending ? (
        <div
          role="alert"
          style={{ backgroundColor: "#FEF3C7", color: "#92400E", borderColor: "#92400E" }}
          className="rounded border px-4 py-3 text-sm"
        >
          <p className="font-semibold">Đã lưu trên máy — chưa gửi lên máy chủ</p>
          <p className="mt-1 leading-relaxed">
            Bài làm và phiếu bên dưới đang giữ an toàn theo mã{" "}
            <span className="nums font-semibold">{studentCode}</span>. Khi có mạng, hệ thống sẽ tự
            gửi lên máy chủ và cập nhật trạng thái đối chiếu.
          </p>
        </div>
      ) : (
        <div
          role="status"
          className="rounded border border-status-success bg-status-success-wash px-4 py-3 text-sm text-status-success-deep"
        >
          <p className="font-semibold">Đã nộp bài lên máy chủ</p>
          <p className="mt-0.5">
            Bài làm của mã <span className="nums font-semibold">{studentCode}</span> đã được ghi
            nhận. Em không thể sửa lại đáp án sau khi nộp.
          </p>
        </div>
      )}

      {/* Phieu canh bao sat lo gui Truong ban (HTML/CSS phang, dung truc tiep tu TaskAttempt cuc bo) */}
      {isRainLog && (
        <Card className="space-y-3 border-brand-600 p-4">
          <div className="border-b border-border-passive pb-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-700">
              Sản phẩm thực hành · Bản lưu tại máy
            </p>
            <CardTitle className="mt-0.5">Phiếu cảnh báo sạt lở gửi Trưởng bản</CardTitle>
            <p className="nums mt-0.5 text-xs text-ink-500">
              Người lập: {studentCode} · Thời gian làm: {Math.max(1, Math.round(attempt.totalActiveSec / 60))} phút
            </p>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div className="rounded border border-border-passive bg-surface-page p-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-500">
                1. Ngày nghi lỗi cảm biến
              </dt>
              <dd className="mt-0.5 font-semibold text-ink-900">{faultyDayLabel}</dd>
            </div>
            <div className="rounded border border-border-passive bg-surface-page p-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-500">
                2. Tổng lượng mưa Ngày 5–7
              </dt>
              <dd className="nums mt-0.5 font-semibold text-ink-900">{totalRainLabel}</dd>
            </div>
            <div className="rounded border border-border-passive bg-surface-page p-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-500">
                3. Quyết định báo tin
              </dt>
              <dd className="mt-0.5 text-ink-800">{decisionLabel}</dd>
            </div>
            <div className="rounded border border-border-passive bg-surface-card p-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-500">
                4. Tin nhắn gửi Trưởng bản
              </dt>
              <dd className="mt-1 whitespace-pre-wrap font-medium leading-relaxed text-ink-900">
                {alertMessage || "(Chưa viết tin báo)"}
              </dd>
            </div>
          </dl>

          <Button type="button" variant="secondary" onClick={handleCopyAlert} className="w-full">
            {copiedAlert ? "Đã sao chép phiếu cảnh báo" : "Sao chép phiếu cảnh báo"}
          </Button>
        </Card>
      )}

      {/* Teacher-Gated Debrief (chi hien modelAnswer khi giao vien da mo cong cho lop) */}
      <WorkSampleDebriefView
        studentCode={studentCode}
        taskId={task.id}
        taskVersion={task.version}
        attemptId={attempt.attemptId}
        queuedOffline={isOfflinePending}
        initialStatus={initialDebriefStatus}
        initialRubricResults={attempt.rubricCheckResults}
        onDebriefLoaded={setLoadedDebrief}
      />

      {/* Tom tat ky nang & lo trinh (HTML/CSS phang) */}
      <Card className={`p-4 ${lowTolerance ? "border-status-warning bg-status-warning-surface" : ""}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-status-warning">
          {lowTolerance ? "Phát hiện loại trừ có giá trị" : "Góc nhìn tự đối chiếu"}
        </p>
        <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-900">
          {loadedDebrief?.postTaskSummary.disconfirmationInsight ?? task.postTaskLoop.disconfirmationInsight}
        </p>
      </Card>

      <Card className="space-y-4 p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-700">
            Tóm tắt kỹ năng & Lộ trình sau lớp 9
          </p>
          <CardTitle className="mt-0.5">Kỹ năng đã thực hành trong bài</CardTitle>
        </div>

        <ul className="space-y-1.5">
          {task.postTaskLoop.pathwayBridge.keyFoundationSkills.map((skill, i) => (
            <li
              key={i}
              className="rounded border border-border-passive bg-surface-sunken px-3 py-2 text-sm font-semibold text-ink-900"
            >
              • {skill}
            </li>
          ))}
        </ul>

        <div className="space-y-2.5 border-t border-border-passive pt-3">
          <div className="rounded border border-border-passive bg-surface-page p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-600">
              Hướng 1 · Hệ nghề 9+ / Trung cấp – Cao đẳng
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-900">
              {task.postTaskLoop.pathwayBridge.vocationalPath ??
                "Nhóm nghề này bắt buộc học hết THPT trước."}
            </p>
          </div>
          <div className="rounded border border-border-passive bg-surface-page p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-600">
              Hướng 2 · THPT → Cao đẳng / Đại học
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-900">
              {task.postTaskLoop.pathwayBridge.academicPath}
            </p>
          </div>
        </div>

        <div className="border-t border-border-passive pt-3">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
            Bước thử nhỏ trong tuần
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-800">
            {task.postTaskLoop.microNextStep}
          </p>
        </div>

        <div className="border-t border-border-passive pt-3">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
            Đoạn tóm tắt gửi bố mẹ / thầy cô chủ nhiệm
          </p>
          <blockquote className="mt-1.5 rounded border border-border-passive bg-surface-page p-3 text-sm leading-relaxed text-ink-800">
            “{task.postTaskLoop.parentSummarySnippet}”
          </blockquote>
          <Button
            type="button"
            variant="secondary"
            onClick={handleCopyParentSnippet}
            className="mt-2.5 w-full"
          >
            {copiedParent ? "Đã sao chép gửi bố mẹ / thầy cô" : "Sao chép gửi bố mẹ / thầy cô"}
          </Button>
        </div>
      </Card>

      {/* Nhom doi lap */}
      <Card className="space-y-3 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">
          So sánh với nhóm nghề đối lập
        </p>
        <div className="space-y-2">
          {task.contrastingDomainCodes.map((code) => {
            const d = getDomain(code);
            if (!d) return null;
            const nextTask = contrastingActiveTasks.find((t) => t.domainCode === code) ?? null;
            return (
              <div
                key={code}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-border-passive bg-surface-page p-3"
              >
                <Badge colorHex={d.colorHex}>
                  {d.icon} {d.name}
                </Badge>
                {nextTask ? (
                  <Link
                    href={`/hoc-sinh/trai-nghiem/${nextTask.id}`}
                    className="text-sm font-semibold text-brand-700 underline"
                  >
                    Thử ngay →
                  </Link>
                ) : (
                  <span className="text-xs text-ink-500">Sắp mở sau bản mẫu</span>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <LinkButton href="/hoc-sinh/trai-nghiem" variant="primary" className="w-full">
        Về trang Trải nghiệm nghề
      </LinkButton>
    </div>
  );
}
