"use client";

import { useEffect, useRef, useState } from "react";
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
import { buildDeliverableCard } from "@/lib/work-samples/deliverables";
import { recommendContrastingTasks } from "@/lib/work-samples/engine";
import type { TaskAttempt } from "@/lib/work-samples/types";
import { getWorkstationSpec, type VoluntaryPullCard } from "@/lib/work-samples/workstations";
import { WorkSampleDebriefView } from "./WorkSampleDebriefView";

function makeEventUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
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
  const [copiedDeliverable, setCopiedDeliverable] = useState(false);
  const [copiedParent, setCopiedParent] = useState(false);
  const [openedPullIds, setOpenedPullIds] = useState<string[]>([]);
  const [completedPullIds, setCompletedPullIds] = useState<string[]>([]);
  const openedAtRef = useRef<Record<string, number>>({});
  const flushedPullRef = useRef<Set<string>>(new Set());
  const [loadedDebrief, setLoadedDebrief] = useState<DebriefComparisonPayload | null>(
    initialDebriefStatus?.ok && initialDebriefStatus.status === "unlocked"
      ? initialDebriefStatus.debrief
      : null
  );

  const workstation = getWorkstationSpec(task.id);
  const energizedFacet =
    workstation?.facets.find((f) => f.id === attempt.reflection?.mostEnergizingFacet) ??
    workstation?.facets[0] ??
    null;
  const drainedFacet =
    workstation?.facets.find((f) => f.id === attempt.reflection?.mostDrainingFacet) ?? null;

  const isOfflinePending = queuedOffline || attempt.syncedAt === null;
  const frictionTolerance = attempt.reflection?.frictionTolerance ?? 3;
  const lowTolerance = frictionTolerance <= 2;
  const contrastingActiveTasks = recommendContrastingTasks(
    task.domainCode,
    allTasks,
    new Set([task.id])
  );

  // Dung truc tiep san pham cam ve phia client tu TaskAttempt cuc bo
  const deliverable = buildDeliverableCard(task, attempt, studentCode);

  function flushVoluntaryPullDwell(cardId: string, completed: boolean) {
    const startMs = openedAtRef.current[cardId];
    if (!startMs) return;
    const dwellMs = Math.max(0, Math.min(3_600_000, Date.now() - startMs));
    delete openedAtRef.current[cardId];
    const dedupKey = `${cardId}:${completed ? "done" : "close"}`;
    if (flushedPullRef.current.has(dedupKey)) return;
    flushedPullRef.current.add(dedupKey);

    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    fetch("/api/work-samples/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        studentCode,
        events: [
          {
            eventId: makeEventUuid(),
            attemptId: attempt.attemptId,
            taskId: task.id,
            taskVersion: task.version,
            eventType: "voluntary_pull_opened",
            stepId: null,
            durationMs: dwellMs,
            meta: {
              cardId,
              domainCode: task.domainCode,
              dwell_ms: dwellMs,
              completed,
            },
            occurredAt: new Date().toISOString(),
          },
        ],
      }),
    }).catch(() => {
      // non-blocking telemetry
    });
  }

  useEffect(() => {
    const flushAllOpen = () => {
      for (const cardId of Object.keys(openedAtRef.current)) {
        flushVoluntaryPullDwell(cardId, false);
      }
    };
    window.addEventListener("pagehide", flushAllOpen);
    return () => {
      window.removeEventListener("pagehide", flushAllOpen);
      flushAllOpen();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt.attemptId, studentCode, task.id, task.version]);

  function handleToggleVoluntaryPull(card: VoluntaryPullCard) {
    const isOpening = !openedPullIds.includes(card.id);
    if (isOpening) {
      openedAtRef.current[card.id] = Date.now();
      setOpenedPullIds((prev) => [...prev, card.id]);
    } else {
      flushVoluntaryPullDwell(card.id, completedPullIds.includes(card.id));
      setOpenedPullIds((prev) => prev.filter((id) => id !== card.id));
    }
  }

  function handleMarkPullDone(card: VoluntaryPullCard) {
    if (!completedPullIds.includes(card.id)) {
      setCompletedPullIds((prev) => [...prev, card.id]);
    }
    flushVoluntaryPullDwell(card.id, true);
  }

  async function handleCopyDeliverable() {
    try {
      await navigator.clipboard.writeText(deliverable.plainText);
      setCopiedDeliverable(true);
      setTimeout(() => setCopiedDeliverable(false), 3000);
    } catch {
      setCopiedDeliverable(false);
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
    <div className="space-y-6">
      {/* Bang-ron canh bao bat buoc khi chua dong bo len server: #92400E tren #FEF3C7 */}
      {isOfflinePending ? (
        <div
          role="alert"
          style={{ backgroundColor: "#FEF3C7", color: "#92400E", borderColor: "#92400E" }}
          className="rounded-2xl border px-5 py-4 text-sm"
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
          className="notice-success"
        >
          <p className="font-semibold">Đã nộp bài lên máy chủ</p>
          <p className="mt-0.5">
            Bài làm của mã <span className="nums font-semibold">{studentCode}</span> đã được ghi
            nhận. Em không thể sửa lại đáp án sau khi nộp.
          </p>
        </div>
      )}

      {/* San pham cam ve dong (HTML/CSS phang, dung truc tiep tu TaskAttempt cuc bo) */}
      <Card className="space-y-4 rounded-3xl border-[#1E3A5F]/40">
        <div className="border-b border-[#D2D2D7]/60 pb-3">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#1E3A5F]">
            {deliverable.eyebrow}
          </p>
          <CardTitle className="mt-1">{deliverable.title}</CardTitle>
          <p className="nums mt-1 text-xs text-[#6E6E73]">
            Người lập: {studentCode} · Thời gian làm:{" "}
            {Math.max(1, Math.round(attempt.totalActiveSec / 60))} phút
          </p>
        </div>

        {deliverable.disclaimer && (
          <p className="notice-error text-xs font-medium">
            {deliverable.disclaimer}
          </p>
        )}

        <dl className="space-y-2.5 text-sm">
          {deliverable.fields.map((field) => (
            <div
              key={field.label}
              className="rounded-xl border border-[#D2D2D7]/60 bg-[#F5F5F7] p-3.5"
            >
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
                {field.label}
              </dt>
              <dd
                className={`mt-1 text-[#1D1D1F] ${
                  field.multiline ? "whitespace-pre-wrap leading-relaxed" : "font-semibold"
                }`}
              >
                {field.value}
              </dd>
            </div>
          ))}
        </dl>

        <Button
          type="button"
          variant="secondary"
          onClick={handleCopyDeliverable}
          className="w-full"
        >
          {copiedDeliverable ? "Đã sao chép phiếu" : "Sao chép phiếu thực hành"}
        </Button>
      </Card>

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

      {/* Man hinh Giai ma thuc te (Mat khuat ngoai man hinh + Ban do re nhanh nghe lan can) */}
      {workstation && (
        <Card className="space-y-4 rounded-3xl border-[#1D1D1F]/15">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#1E3A5F]">
              Giải mã thực tế · 2 phút cuối ca
            </p>
            <CardTitle className="mt-1">Mặt khuất ngoài màn hình điện thoại</CardTitle>
            <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">
              Vừa rồi em mới nếm thử khâu:{" "}
              <span className="font-semibold text-[#1D1D1F]">
                {workstation.realityCheck.simulatedSlice}
              </span>
            </p>
          </div>

          <ul className="space-y-2 text-sm leading-relaxed text-[#1D1D1F]">
            {workstation.realityCheck.offScreenReality.map((item, idx) => (
              <li
                key={idx}
                className="rounded-2xl border border-[#D2D2D7]/70 bg-[#F5F5F7] px-4 py-3 text-xs leading-relaxed"
              >
                • {item}
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#D2D2D7]/70 bg-[#F5F5F7] p-3.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-[#6E6E73]">
                Nhịp công việc lặp lại (Routine)
              </p>
              <p className="mt-1 leading-relaxed text-[#1D1D1F]">
                {workstation.realityCheck.routineShareNote}
              </p>
            </div>
            <div className="rounded-2xl border border-[#D2D2D7]/70 bg-[#F5F5F7] p-3.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-[#6E6E73]">
                Thu nhập khởi điểm tham khảo
              </p>
              <p className="mt-1 leading-relaxed text-[#1D1D1F]">
                {workstation.realityCheck.starterIncomeRange}
              </p>
            </div>
          </div>

          {/* Ban do re nhanh nghe lan can dong theo khau hoc sinh thich nhat */}
          {energizedFacet && (
            <div className="space-y-2.5 border-t border-[#D2D2D7]/60 pt-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F]">
                  Bản đồ rẽ nhánh nghề lân cận
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">
                  Vì em thấy cuốn nhất ở khâu{" "}
                  <span className="font-semibold text-[#1D1D1F]">“{energizedFacet.shortTag}”</span>
                  {drainedFacet && drainedFacet.id !== energizedFacet.id ? (
                    <>
                      {" "}
                      (và dễ nản nhất ở{" "}
                      <span className="font-semibold text-[#92400E]">“{drainedFacet.shortTag}”</span>
                      )
                    </>
                  ) : null}
                  , em có thể mở rộng tìm hiểu thêm các nghề cùng trục kỹ năng sau:
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {energizedFacet.adjacentCareers.map((ac) => (
                  <div
                    key={ac.title}
                    className="rounded-2xl border border-[#1E3A5F]/25 bg-[#1E3A5F]/[0.04] p-3.5"
                  >
                    <p className="text-xs font-bold text-[#1D1D1F]">{ac.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{ac.whyMatch}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* 3 The kham pha tu nguyen (Voluntary Pull — hoan toan khong bat buoc) */}
      {workstation && workstation.voluntaryPullCards.length > 0 && (
        <Card className="space-y-3 rounded-3xl">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
              Mở rộng tự nguyện · Hoàn toàn không bắt buộc
            </p>
            <CardTitle className="mt-1">Nếu em còn tò mò về nghề này</CardTitle>
            <p className="mt-1 text-xs text-[#6E6E73]">
              Ca thực tập đã xong. Em chỉ bấm mở những thẻ em thực sự muốn đọc thêm nhé.
            </p>
          </div>

          <div className="space-y-2.5">
            {workstation.voluntaryPullCards.map((card) => {
              const opened = openedPullIds.includes(card.id);
              return (
                <div
                  key={card.id}
                  className="overflow-hidden rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7]"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleVoluntaryPull(card)}
                    className="focus-ring flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <div>
                      <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#1E3A5F]">
                        {card.badge}
                      </span>
                      <p className="mt-1 text-sm font-semibold text-[#1D1D1F]">{card.title}</p>
                      <p className="text-xs text-[#6E6E73]">{card.subtitle}</p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#1E3A5F]">
                      {opened ? "Thu gọn" : "Đọc thêm →"}
                    </span>
                  </button>

                  {opened && (
                    <div className="space-y-3 border-t border-[#D2D2D7]/60 bg-white px-4 py-3.5 text-xs leading-relaxed text-[#1D1D1F]">
                      {card.sections.map((sec, idx) => (
                        <div key={idx} className="space-y-1.5">
                          <p className="font-bold text-[#1E3A5F]">{sec.heading}</p>
                          {sec.lines.map((line, lIdx) => (
                            <p key={lIdx}>• {line}</p>
                          ))}
                        </div>
                      ))}
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleMarkPullDone(card)}
                          disabled={completedPullIds.includes(card.id)}
                          className={`focus-ring min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-semibold ${
                            completedPullIds.includes(card.id)
                              ? "border-status-success bg-status-success-wash text-status-success-deep"
                              : "border-[#1E3A5F] bg-[#1E3A5F]/[0.06] text-[#1E3A5F]"
                          }`}
                        >
                          {completedPullIds.includes(card.id)
                            ? "✓ Đã đọc xong thẻ này"
                            : "Đánh dấu đã đọc xong"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Tom tat ky nang & lo trinh (HTML/CSS phang) */}
      <Card className={`rounded-3xl ${lowTolerance ? "border-status-warning/40 bg-status-warning-surface" : ""}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-status-warning">
          {lowTolerance ? "Phát hiện loại trừ có giá trị" : "Góc nhìn tự đối chiếu"}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#1D1D1F]">
          {loadedDebrief?.postTaskSummary.disconfirmationInsight ??
            task.postTaskLoop.disconfirmationInsight}
        </p>
      </Card>

      <Card className="space-y-5 rounded-3xl">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#1E3A5F]">
            Tóm tắt kỹ năng & Lộ trình sau lớp 9
          </p>
          <CardTitle className="mt-1">Kỹ năng đã thực hành trong bài</CardTitle>
        </div>

        <ul className="space-y-2">
          {task.postTaskLoop.pathwayBridge.keyFoundationSkills.map((skill, i) => (
            <li
              key={i}
              className="rounded-xl border border-[#D2D2D7]/60 bg-[#F5F5F7] px-4 py-2.5 text-sm font-medium text-[#1D1D1F]"
            >
              • {skill}
            </li>
          ))}
        </ul>

        <div className="space-y-3 border-t border-[#D2D2D7]/60 pt-4">
          {task.postTaskLoop.pathwayBridge.vocationalPath ? (
            <div className="rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
                Hướng 1 · Hệ nghề 9+ / Trung cấp – Cao đẳng
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1D1D1F]">
                {task.postTaskLoop.pathwayBridge.vocationalPath}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-status-warning/40 bg-status-warning-surface p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-status-warning">
                Lưu ý bắt buộc về lộ trình
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-status-warning">
                Nhóm nghề này không có hệ học nghề thẳng sau lớp 9 — bắt buộc hoàn thành THPT rồi
                học Cao đẳng/Đại học.
              </p>
            </div>
          )}
          <div className="rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
              {task.postTaskLoop.pathwayBridge.vocationalPath
                ? "Hướng 2 · THPT → Cao đẳng / Đại học"
                : "Lộ trình chính · THPT → Cao đẳng / Đại học"}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1D1D1F]">
              {task.postTaskLoop.pathwayBridge.academicPath}
            </p>
          </div>
        </div>

        <div className="border-t border-[#D2D2D7]/60 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
            Bước thử nhỏ trong tuần
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#1D1D1F]">
            {task.postTaskLoop.microNextStep}
          </p>
        </div>

        <div className="border-t border-[#D2D2D7]/60 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
            Đoạn tóm tắt gửi bố mẹ / thầy cô chủ nhiệm
          </p>
          <blockquote className="mt-2 rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7] p-4 text-sm leading-relaxed text-[#1D1D1F]">
            “{task.postTaskLoop.parentSummarySnippet}”
          </blockquote>
          <Button
            type="button"
            variant="secondary"
            onClick={handleCopyParentSnippet}
            className="mt-3 w-full"
          >
            {copiedParent ? "Đã sao chép gửi bố mẹ / thầy cô" : "Sao chép gửi bố mẹ / thầy cô"}
          </Button>
        </div>
      </Card>

      <Card className="space-y-4 rounded-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
          So sánh với nhóm nghề đối lập
        </p>
        <div className="space-y-2.5">
          {task.contrastingDomainCodes.map((code) => {
            const d = getDomain(code);
            if (!d) return null;
            const nextTask = contrastingActiveTasks.find((t) => t.domainCode === code) ?? null;
            return (
              <div
                key={code}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7] px-4 py-3"
              >
                <Badge colorHex={d.colorHex}>
                  {d.icon} {d.name}
                </Badge>
                {nextTask ? (
                  <Link
                    href={`/hoc-sinh/trai-nghiem/${nextTask.id}?policy=contrasting`}
                    className="apple-link text-sm font-medium"
                  >
                    Thử ngay →
                  </Link>
                ) : (
                  <span className="text-xs text-[#6E6E73]">Sắp mở sau bản mẫu</span>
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
