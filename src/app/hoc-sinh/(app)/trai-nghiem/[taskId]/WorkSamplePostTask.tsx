"use client";

import { useState } from "react";
import Link from "next/link";
import { getDomain } from "@/lib/domains";
import { Badge } from "@/components/ui/Badge";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { evaluateScoringSignals, recommendContrastingTasks } from "@/lib/work-samples/engine";
import type { ExplorationTask, TaskAttempt } from "@/lib/work-samples/types";

export function WorkSamplePostTask({
  task,
  attempt,
  allTasks,
  queuedOffline,
  onRetryFresh,
}: {
  task: ExplorationTask;
  attempt: TaskAttempt;
  allTasks: ExplorationTask[];
  queuedOffline: boolean;
  onRetryFresh: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const signals = evaluateScoringSignals(task, attempt);
  const frictionTolerance = attempt.reflection?.frictionTolerance ?? 3;
  const lowTolerance = frictionTolerance <= 2;
  const contrastingActiveTasks = recommendContrastingTasks(task.domainCode, allTasks, new Set([task.id]));

  async function handleCopyParentSnippet() {
    try {
      await navigator.clipboard.writeText(task.postTaskLoop.parentSummarySnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card
        className={`animate-clay-rise p-5 ${
          queuedOffline ? "bg-status-warning-wash" : "bg-status-success-wash"
        }`}
      >
        <p
          className={`text-xs font-extrabold uppercase tracking-[0.08em] ${
            queuedOffline ? "text-status-warning" : "text-status-success"
          }`}
        >
          {queuedOffline ? "Đã lưu trên máy (chờ có mạng)" : "Đã hoàn thành trải nghiệm nghề"}
        </p>
        <h2
          className={`balance mt-1 text-lg font-extrabold ${
            queuedOffline ? "text-ink-900" : "text-status-success-deep"
          }`}
        >
          {task.title}
        </h2>
        <p
          className={`pretty mt-1 text-sm font-semibold leading-relaxed ${
            queuedOffline ? "text-status-warning" : "text-status-success"
          }`}
        >
          {queuedOffline
            ? "Bài làm của em đã được lưu an toàn trên trình duyệt và sẽ tự gửi lên hệ thống ngay khi có mạng lại."
            : `Em đã đối chiếu xong ${signals.calibrationSummary.total} bước thực hành (${signals.calibrationSummary.matched} bước khớp hoàn toàn, ${signals.calibrationSummary.partial} bước khớp một phần).`}
        </p>

        {signals.hintSignalLabel && (
          <div className="mt-3 rounded-clay-sm border border-brand-600 bg-clay-surface px-3.5 py-2.5">
            <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-brand-700">
              Tín hiệu đáng chú ý
            </p>
            <p className="mt-0.5 text-sm font-bold text-ink-900">🌱 {signals.hintSignalLabel}</p>
            <p className="pretty mt-0.5 text-sm font-medium text-ink-600">
              Em có dùng gợi ý công thức/cách làm nhưng vẫn hoàn thành tốt và thấy hứng thú với thử thách nghề.
            </p>
          </div>
        )}
      </Card>

      {/* Chiêm nghiệm loại trừ (Disconfirmation Insight) */}
      <Card className={`p-5 ${lowTolerance ? "border-terracotta-600 bg-terracotta-50" : ""}`}>
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-terracotta-700">
          {lowTolerance ? "Phát hiện loại trừ có giá trị" : "Góc nhìn tự đối chiếu"}
        </p>
        <p className="pretty mt-1.5 text-sm font-semibold leading-relaxed text-ink-900">
          {task.postTaskLoop.disconfirmationInsight}
        </p>
      </Card>

      {/* Bước thử nhỏ trong tuần (Micro Next Step) */}
      <Card className="p-5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Hành động nhỏ trong tuần</CardTitle>
          {attempt.selectedMicroNextStep && (
            <span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-extrabold text-brand-700">
              Đã chọn thử
            </span>
          )}
        </div>
        <p className="pretty mt-2 text-sm font-medium leading-relaxed text-ink-800">
          {task.postTaskLoop.microNextStep}
        </p>
      </Card>

      {/* Cầu nối phân luồng (Pathway Bridge) */}
      <Card className="space-y-4 p-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-brand-700">
            Cầu nối phân luồng sau lớp 9 & THPT
          </p>
          <CardTitle className="mt-0.5">Lộ trình học & việc làm tại địa phương</CardTitle>
        </div>

        <div className="space-y-3">
          <div className="rounded-clay-sm border border-clay-line bg-clay-sunken p-3.5">
            <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-600">
              Hướng 1 · Học nghề sớm sau THCS (Hệ 9+ / Trung cấp - Cao đẳng)
            </p>
            {task.postTaskLoop.pathwayBridge.vocationalPath ? (
              <p className="pretty mt-1 text-sm font-medium leading-relaxed text-ink-900">
                {task.postTaskLoop.pathwayBridge.vocationalPath}
              </p>
            ) : (
              <p className="pretty mt-1 text-sm font-bold leading-relaxed text-terracotta-700">
                Nhóm nghề này không có hệ học nghề thẳng sau lớp 9 — bắt buộc hoàn thành THPT trước.
              </p>
            )}
          </div>

          <div className="rounded-clay-sm border border-clay-line bg-clay-sunken p-3.5">
            <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-600">
              Hướng 2 · Học tiếp THPT → Cao đẳng / Đại học
            </p>
            <p className="pretty mt-1 text-sm font-medium leading-relaxed text-ink-900">
              {task.postTaskLoop.pathwayBridge.academicPath}
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-500">
            Công việc thực tế ở huyện / tỉnh
          </p>
          <ul className="mt-1.5 space-y-1">
            {task.postTaskLoop.pathwayBridge.localJobExamples.map((job, i) => (
              <li key={i} className="text-sm font-medium text-ink-800">
                • {job}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-500">
            Kỹ năng nền tảng cần rèn từ bây giờ
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {task.postTaskLoop.pathwayBridge.keyFoundationSkills.map((skill, i) => (
              <span
                key={i}
                className="rounded-clay-sm border border-clay-line bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-800"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* Đoạn tóm tắt gửi phụ huynh / GVCN */}
      <Card className="space-y-3 p-5">
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-ink-500">
          Chia sẻ với bố mẹ hoặc thầy cô chủ nhiệm
        </p>
        <blockquote className="rounded-clay-sm border border-clay-line bg-clay-bg p-3.5 text-sm font-medium leading-relaxed text-ink-800">
          “{task.postTaskLoop.parentSummarySnippet}”
        </blockquote>
        <Button type="button" variant="secondary" onClick={handleCopyParentSnippet} className="w-full">
          {copied ? "✓ Đã sao chép đoạn tóm tắt" : "📋 Sao chép gửi bố mẹ / thầy cô"}
        </Button>
      </Card>

      {/* Gợi ý cặp domain ma sát đối lập */}
      <Card className="space-y-3 p-5">
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-ink-500">
          So sánh với kiểu công việc đối lập
        </p>
        <p className="pretty text-sm font-medium text-ink-600">
          Để biết mình hợp làm việc với số liệu hay hợp tương tác con người / sáng tạo hơn, hãy đối chiếu cảm giác với các nhóm đối lập sau:
        </p>
        <div className="space-y-2.5">
          {task.contrastingDomainCodes.map((code) => {
            const d = getDomain(code);
            if (!d) return null;
            const nextTask = contrastingActiveTasks.find((t) => t.domainCode === code) ?? null;
            return (
              <div
                key={code}
                className="flex flex-wrap items-center justify-between gap-2 rounded-clay-sm border border-clay-line bg-clay-bg p-3"
              >
                <Badge colorHex={d.colorHex}>
                  {d.icon} {d.name}
                </Badge>
                {nextTask ? (
                  <Link
                    href={`/hoc-sinh/trai-nghiem/${nextTask.id}`}
                    className="text-sm font-bold text-brand-700 underline"
                  >
                    Thử ngay →
                  </Link>
                ) : (
                  <span className="text-xs font-bold text-ink-500">Sắp mở sau bản mẫu</span>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row">
        <LinkButton href="/hoc-sinh/trai-nghiem" variant="primary" className="flex-1">
          Về trang Trải nghiệm nghề
        </LinkButton>
        <Button type="button" variant="secondary" onClick={onRetryFresh}>
          Làm lại bài mẫu này
        </Button>
      </div>
    </div>
  );
}
