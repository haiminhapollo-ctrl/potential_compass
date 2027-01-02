"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import type {
  DebriefComparisonPayload,
  DebriefStatusResponse,
} from "@/lib/work-samples/contracts";
import {
  loadDebriefCache,
  saveDebriefCache,
} from "@/lib/work-samples/offline-storage";
import { suggestCalibrationFromRubric } from "@/lib/work-samples/engine";
import type { CalibrationOutcome } from "@/lib/work-samples/types";

const OUTCOME_META: Record<CalibrationOutcome, { label: string; className: string }> = {
  matched: {
    label: "Khớp hướng xử lý",
    className: "border-status-success bg-status-success-wash text-status-success-deep",
  },
  partial: {
    label: "Khớp một phần",
    className: "border-status-warning bg-status-warning-wash text-status-warning",
  },
  missed: {
    label: "Khác hướng xử lý",
    className: "border-status-error bg-status-error-wash text-status-error-deep",
  },
};

export function WorkSampleDebriefView({
  studentCode,
  taskId,
  taskVersion,
  attemptId,
  queuedOffline,
  initialStatus,
  initialRubricResults,
  onDebriefLoaded,
}: {
  studentCode: string;
  taskId: string;
  taskVersion: number;
  attemptId: string;
  queuedOffline: boolean;
  initialStatus: DebriefStatusResponse | null;
  initialRubricResults: Record<string, Record<string, boolean>>;
  onDebriefLoaded?: (payload: DebriefComparisonPayload) => void;
}) {
  const [debrief, setDebrief] = useState<DebriefComparisonPayload | null>(
    initialStatus?.ok && initialStatus.status === "unlocked" ? initialStatus.debrief : null
  );
  const [gateNote, setGateNote] = useState<string>(
    initialStatus?.ok && initialStatus.status === "locked"
      ? initialStatus.message
      : "Giáo viên chưa mở phần đối chiếu cho lớp mình. Khi thầy cô bấm Mở đối chiếu lúc cuối tiết, em bấm nút bên dưới để tải về xem."
  );
  const [checking, setChecking] = useState(false);
  const [checkFeedback, setCheckFeedback] = useState<string | null>(null);
  const [usedOfflineCache, setUsedOfflineCache] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "compare">("all");
  const [rubricResults, setRubricResults] =
    useState<Record<string, Record<string, boolean>>>(initialRubricResults);
  const [savingRubricStep, setSavingRubricStep] = useState<string | null>(null);

  // Neu da mo tren server thi cache cuc bo theo `studentCode`; neu dang offline thi doc lai cache cu
  useEffect(() => {
    if (initialStatus?.ok && initialStatus.status === "unlocked") {
      saveDebriefCache(studentCode, initialStatus.debrief);
      setDebrief(initialStatus.debrief);
      setUsedOfflineCache(false);
      onDebriefLoaded?.(initialStatus.debrief);
      return;
    }

    const cached = loadDebriefCache(studentCode, taskId, taskVersion);
    if (cached && cached.payload.attemptId === attemptId) {
      setDebrief(cached.payload);
      setUsedOfflineCache(true);
      onDebriefLoaded?.(cached.payload);
    }
  }, [attemptId, initialStatus, onDebriefLoaded, studentCode, taskId, taskVersion]);

  async function handleCheckStatus() {
    if (checking) return;
    setChecking(true);
    setCheckFeedback(null);
    try {
      const res = await fetch(`/api/work-samples/debrief?taskId=${encodeURIComponent(taskId)}`, {
        method: "GET",
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as DebriefStatusResponse | null;
      if (!data || !data.ok) {
        setCheckFeedback("Chưa kiểm tra được trạng thái (có thể mạng yếu). Em thử lại sau nhé.");
        return;
      }
      if (data.status === "unlocked") {
        saveDebriefCache(studentCode, data.debrief);
        setDebrief(data.debrief);
        setUsedOfflineCache(false);
        setCheckFeedback("Đã mở và lưu phần đối chiếu vào máy — về nhà mất mạng em vẫn đọc lại được.");
        onDebriefLoaded?.(data.debrief);
        return;
      }
      if (data.status === "locked") {
        setGateNote(data.message);
        setCheckFeedback("Giáo viên vẫn chưa mở đối chiếu cho lớp mình.");
        return;
      }
      setGateNote(data.message);
      setCheckFeedback("Hệ thống chưa nhận được bài nộp của em trên máy chủ.");
    } catch {
      const cached = loadDebriefCache(studentCode, taskId, taskVersion);
      if (cached && cached.payload.attemptId === attemptId) {
        setDebrief(cached.payload);
        setUsedOfflineCache(true);
        setCheckFeedback("Đang mất mạng — hiển thị bản đối chiếu đã lưu sẵn trên máy.");
      } else {
        setCheckFeedback("Đang mất mạng nên chưa kiểm tra được trạng thái từ giáo viên.");
      }
    } finally {
      setChecking(false);
    }
  }

  async function handleToggleRubric(stepId: string, rcId: string, val: boolean) {
    const nextStep = { ...(rubricResults[stepId] ?? {}), [rcId]: val };
    setRubricResults((prev) => ({ ...prev, [stepId]: nextStep }));

    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    setSavingRubricStep(stepId);
    try {
      await fetch("/api/work-samples/rubric", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          taskId,
          stepId,
          checks: nextStep,
        }),
      });
    } catch {
      // ignore offline rubric save errors; local state stays visible
    } finally {
      setSavingRubricStep(null);
    }
  }

  if (!debrief) {
    return (
      <Card className="space-y-3 p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">
            Đối chiếu cách làm của người làm nghề
          </p>
          <CardTitle className="mt-0.5">
            {queuedOffline ? "Chờ gửi bài lên máy chủ" : "Đang khóa chờ giáo viên mở"}
          </CardTitle>
        </div>

        <p className="text-sm leading-relaxed text-ink-700">
          {queuedOffline
            ? "Bài của em đang lưu trên máy. Khi có mạng và hệ thống gửi bài xong, em có thể kiểm tra trạng thái mở đối chiếu của lớp tại đây."
            : gateNote}
        </p>

        {checkFeedback && (
          <p
            role="status"
            className="rounded-xl border border-status-warning bg-status-warning-wash px-3 py-2 text-xs font-semibold text-status-warning"
          >
            {checkFeedback}
          </p>
        )}

        <Button
          type="button"
          variant="secondary"
          disabled={checking || queuedOffline}
          onClick={handleCheckStatus}
          className="w-full"
        >
          {checking ? "Đang kiểm tra…" : "Kiểm tra trạng thái"}
        </Button>
      </Card>
    );
  }

  const visibleSteps =
    activeTab === "compare"
      ? debrief.steps.filter((s) => s.calibrationOutcome !== "matched")
      : debrief.steps;

  return (
    <Card className="space-y-4 p-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-700">
            Đối chiếu đã mở cho lớp
          </p>
          <span className="rounded-full border border-status-success bg-status-success-wash px-2 py-0.5 text-xs font-semibold text-status-success-deep">
            {usedOfflineCache ? "Đọc từ bản lưu trên máy" : "Đã lưu đọc offline"}
          </span>
        </div>
        <CardTitle>Bài của em ↔ Cách người làm nghề xử lý</CardTitle>
        <p className="nums text-xs text-ink-600">
          Khớp: {debrief.calibrationSummary.matched}/{debrief.calibrationSummary.total} bước
          {debrief.calibrationSummary.partial > 0
            ? ` · Một phần: ${debrief.calibrationSummary.partial}`
            : ""}
          {(debrief.calibrationSummary.tradeoffCount ?? 0) > 0
            ? ` · ${debrief.calibrationSummary.tradeoffCount} bước đánh đổi giá trị`
            : ""}
          {debrief.calibrationSummary.pendingOpenReview > 0
            ? ` · ${debrief.calibrationSummary.pendingOpenReview} bước tự kiểm rubric`
            : ""}
        </p>
      </div>

      {debrief.hintSignalLabel && (
        <div className="rounded-xl border border-brand-600 bg-[#FFFFFF] px-3 py-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand-800">
            Tín hiệu đáng chú ý
          </p>
          <p className="mt-0.5 text-sm font-semibold text-ink-900">{debrief.hintSignalLabel}</p>
        </div>
      )}

      {/* Tab don gian xep gon cho man 360px */}
      <div className="flex gap-2" role="tablist" aria-label="Lọc bước đối chiếu">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "all"}
          onClick={() => setActiveTab("all")}
          className={`focus-ring flex-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
            activeTab === "all"
              ? "border-[#0071E3] bg-[#0071E3] text-white hover:bg-[#0077ED]"
              : "border-[#D2D2D7] bg-surface-card text-ink-800"
          }`}
        >
          Tất cả ({debrief.steps.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "compare"}
          onClick={() => setActiveTab("compare")}
          className={`focus-ring flex-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
            activeTab === "compare"
              ? "border-[#0071E3] bg-[#0071E3] text-white hover:bg-[#0077ED]"
              : "border-[#D2D2D7] bg-surface-card text-ink-800"
          }`}
        >
          Cần xem kỹ (
          {
            debrief.steps.filter(
              (s) => s.scoringMode !== "tradeoff" && s.calibrationOutcome !== "matched"
            ).length
          }
          )
        </button>
      </div>

      <div className="space-y-4">
        {visibleSteps.length === 0 ? (
          <p className="rounded-xl border border-status-success bg-status-success-wash p-3 text-sm font-semibold text-status-success-deep">
            Em đã xử lý khớp hoàn toàn tất cả các bước cấu trúc.
          </p>
        ) : (
          visibleSteps.map((step) => {
            const isTradeoff = step.modelAnswer.debriefType === "tradeoff_map" || step.scoringMode === "tradeoff";
            const meta = !isTradeoff && step.calibrationOutcome ? OUTCOME_META[step.calibrationOutcome] : null;
            const rubricChecks = step.modelAnswer.rubricChecks ?? [];
            const stepRubricState = rubricResults[step.stepId] ?? {};
            const rubricSuggestion =
              rubricChecks.length > 0
                ? suggestCalibrationFromRubric(rubricChecks, stepRubricState)
                : null;

            return (
              <div
                key={step.stepId}
                className="space-y-3 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="nums text-xs font-semibold text-ink-500">Bước {step.order}</p>
                    <h3 className="text-sm font-semibold text-ink-900">{step.title}</h3>
                  </div>
                  {isTradeoff ? (
                    <span className="rounded-full border border-brand-600 bg-[#FFFFFF] px-2 py-0.5 text-xs font-semibold text-brand-800">
                      Đánh đổi giá trị (không đúng/sai)
                    </span>
                  ) : (
                    meta && (
                      <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${meta.className}`}>
                        {meta.label}
                      </span>
                    )
                  )}
                </div>

                {/* Xep doc ro rang tren man 360px: Bai cua em -> Cach nguoi lam nghe / Ban do gia tri */}
                <div className="space-y-2">
                  <div className="rounded-xl border border-[#D2D2D7]/80 bg-surface-card p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
                      Bài em đã chốt {step.usedHint ? "(có mở gợi ý)" : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-ink-900">
                      {step.studentResponseLabel}
                    </p>
                  </div>

                  {isTradeoff && step.modelAnswer.valuePaths && step.modelAnswer.valuePaths.length > 0 ? (
                    <div className="space-y-2.5 rounded-xl border border-brand-600 bg-surface-card p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand-700">
                        Bản đồ 2 hệ giá trị
                      </p>
                      <p className="text-sm font-semibold leading-relaxed text-ink-900">
                        {step.modelAnswer.summary}
                      </p>
                      <div className="space-y-2">
                        {step.modelAnswer.valuePaths.map((vp) => {
                          const picked = step.studentResponse === vp.optionId;
                          return (
                            <div
                              key={vp.optionId}
                              className={`rounded-xl border p-2.5 text-xs ${
                                picked
                                  ? "border-brand-700 bg-[#FFFFFF]"
                                  : "border-[#D2D2D7]/80 bg-surface-page"
                              }`}
                            >
                              <p className="font-semibold text-ink-900">
                                {picked ? "✓ Hướng em chọn · " : ""}
                                {vp.valueLabel}
                              </p>
                              <p className="mt-1 text-status-success-deep">
                                <span className="font-semibold">Được:</span> {vp.upside}
                              </p>
                              <p className="mt-0.5 text-status-warning">
                                <span className="font-semibold">Đánh đổi:</span> {vp.downside}
                              </p>
                              <p className="mt-0.5 text-ink-600">
                                <span className="font-semibold">Gần với:</span> {vp.careerSignal}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                      {step.modelAnswer.teacherDiscussionPrompt && (
                        <div className="rounded-xl border border-status-warning bg-status-warning-surface p-2.5 text-xs text-status-warning">
                          <span className="font-semibold">Câu hỏi thảo luận lớp: </span>
                          {step.modelAnswer.teacherDiscussionPrompt}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-brand-600 bg-surface-card p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand-700">
                        Cách người làm nghề xử lý
                      </p>
                      <p className="mt-1 text-sm font-semibold leading-relaxed text-ink-900">
                        {step.modelAnswer.summary}
                      </p>
                      {step.modelAnswer.exactValueLabel && (
                        <p className="nums mt-1 text-xs font-semibold text-brand-700">
                          Đáp án chuẩn: {step.modelAnswer.exactValueLabel}
                        </p>
                      )}
                      <p className="mt-2 text-sm leading-relaxed text-ink-700">
                        {step.modelAnswer.expertReasoning}
                      </p>
                      <div className="mt-2 rounded-xl border border-[#D2D2D7]/80 bg-surface-sunken p-2.5">
                        <p className="text-xs font-semibold text-status-error-deep">
                          Bẫy nhầm lẫn thường gặp
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-700">
                          {step.modelAnswer.commonMistake}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Rubric self-check CHI xuat hien SAU KHI giao vien mo cong */}
                {rubricChecks.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-brand-600 bg-[#FFFFFF] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand-800">
                        Tự kiểm theo {rubricChecks.length} tiêu chí nghề
                      </p>
                      {savingRubricStep === step.stepId && (
                        <span className="text-xs text-ink-500">Đang lưu…</span>
                      )}
                    </div>
                    {rubricChecks.map((rc) => {
                      const val = stepRubricState[rc.id];
                      return (
                        <div
                          key={rc.id}
                          className="rounded-xl border border-[#D2D2D7]/80 bg-surface-card p-2.5"
                        >
                          <p className="text-xs font-semibold leading-relaxed text-ink-900">
                            {rc.label}
                          </p>
                          <div className="mt-2 flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleRubric(step.stepId, rc.id, true)}
                              className={`focus-ring flex-1 rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                                val === true
                                  ? "border-[#0071E3] bg-[#0071E3] text-white hover:bg-[#0077ED]"
                                  : "border-[#D2D2D7] bg-surface-page text-ink-800"
                              }`}
                            >
                              ✓ Có
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleRubric(step.stepId, rc.id, false)}
                              className={`focus-ring flex-1 rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                                val === false
                                  ? "border-status-error-deep bg-status-error text-white"
                                  : "border-[#D2D2D7] bg-surface-page text-ink-800"
                              }`}
                            >
                              ✕ Chưa có
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {rubricSuggestion?.complete && rubricSuggestion.suggested && (
                      <p className="text-xs font-semibold text-brand-800">
                        Kết quả tự kiểm: {OUTCOME_META[rubricSuggestion.suggested].label} (
                        {rubricSuggestion.passedCount}/{rubricSuggestion.totalCount} tiêu chí).
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
