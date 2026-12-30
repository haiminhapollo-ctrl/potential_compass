import "server-only";
import { getRepository } from "@/lib/data";
import {
  checkAntiSpamGuard,
  evaluateScoringSignals,
  evaluateStructuredStep,
  resolveStepScoringMode,
  suggestCalibrationFromRubric,
} from "./engine";
import { isAttemptLowConfidence, normalizeExitReason } from "./attitude-engine";
import { loadActiveExplorationTaskById } from "./loader";
import type {
  DebriefComparisonPayload,
  DebriefStatusResponse,
  DebriefStepComparison,
  WorkSampleSubmitRequest,
} from "./contracts";
import type {
  CalibrationOutcome,
  ExplorationTask,
  InfoProbeResponseValue,
  PlacedGridItem,
  StepResponseValue,
  TaskAttempt,
  TaskStep,
} from "./types";

// ============================================================================
// SERVER-SIDE GRADING & TEACHER-GATED DEBRIEF SERVICE
// ----------------------------------------------------------------------------
// Tat ca quyet dinh cham diem buoc cau truc va mo khoa `modelAnswer` deu nam o
// server:
//  - KHONG tin `classId`, `studentCode` hay `calibrationResults` tu client.
//  - Tra `student.classId` truc tiep tu DB bang `session.id`.
//  - Chi tra `DebriefComparisonPayload` khi:
//      1) `work_sample_debrief_gates(class_id, task_id).is_unlocked === true`
//      2) Hoc sinh da nop xong (`status === 'completed'`).
// ============================================================================

export function normalizeStudentCodeServer(code: string): string {
  return code.trim().toUpperCase();
}

function formatResponseLabel(step: TaskStep, value: StepResponseValue): string {
  if (value === null || value === undefined || value === "") return "(Chưa trả lời)";
  if (typeof value === "object" && !Array.isArray(value)) {
    const probe = value as InfoProbeResponseValue;
    return probe.selectedOptionIds
      .map((id) => step.options?.find((o) => o.id === id)?.label ?? id)
      .join("; ");
  }
  if (
    Array.isArray(value) &&
    value.length > 0 &&
    typeof value[0] === "object"
  ) {
    return (value as PlacedGridItem[])
      .map((p) => `${p.itemId} (${p.x},${p.y})`)
      .join(", ");
  }
  if (step.inputType === "single_choice" && typeof value === "string") {
    return step.options?.find((o) => o.id === value)?.label ?? value;
  }
  if (step.inputType === "multi_select" && Array.isArray(value)) {
    return (value as string[])
      .map((id) => step.options?.find((o) => o.id === id)?.label ?? id)
      .join(", ");
  }
  if (step.inputType === "ordered_list" && Array.isArray(value)) {
    return (value as string[])
      .map((id, idx) => `${idx + 1}. ${step.options?.find((o) => o.id === id)?.label ?? id}`)
      .join(" → ");
  }
  if (step.inputType === "number_calc") {
    return `${value}${step.unit ? ` ${step.unit}` : ""}`;
  }
  if (step.inputType === "offline_paper_confirm") {
    return value === true ? "Đã hoàn thành trên giấy nháp" : "Chưa xác nhận";
  }
  return String(value);
}

function formatExactValueLabel(step: TaskStep): string | undefined {
  const exact = step.modelAnswer.exactValue;
  if (exact === undefined) return undefined;
  return formatResponseLabel(step, exact);
}

/**
 * Cham server-side cho attempt:
 * - Chay `checkAntiSpamGuard` cho moi buoc khi `status === 'completed'`.
 * - Tu cham `calibrationResults` cho buoc cau truc; KHONG tu dien buoc mo / tradeoff.
 * - Tuyet doi KHONG tin `calibrationResults` gui tu client.
 */
export function gradeAttemptOnServer(
  task: ExplorationTask,
  payload: WorkSampleSubmitRequest,
  userId: string,
  priorUserAttempts: TaskAttempt[] = []
): { ok: true; attempt: TaskAttempt } | { ok: false; reason: string } {
  const calibrationResults: Record<string, CalibrationOutcome> = {};
  const rubricCheckResults: Record<string, Record<string, boolean>> = {};

  for (const step of task.steps) {
    const resp = payload.stepResponses[step.id] ?? null;
    const spent = payload.timeSpentPerStepSec[step.id] ?? 0;

    if (payload.status === "completed") {
      const guard = checkAntiSpamGuard(step, resp, spent);
      if (!guard.ok) {
        return { ok: false, reason: `${step.title}: ${guard.reason ?? "Chưa đạt yêu cầu tối thiểu"}` };
      }
    }

    const structuredOutcome = evaluateStructuredStep(step, resp);
    if (structuredOutcome !== null) {
      calibrationResults[step.id] = structuredOutcome;
    } else if (payload.rubricCheckResults?.[step.id] && step.modelAnswer.rubricChecks) {
      const incoming = payload.rubricCheckResults[step.id]!;
      const suggestion = suggestCalibrationFromRubric(step.modelAnswer.rubricChecks, incoming);
      if (suggestion.complete && suggestion.suggested) {
        rubricCheckResults[step.id] = incoming;
        calibrationResults[step.id] = suggestion.suggested;
      }
    }
  }

  // --- Authoritative normalization of DS v2.0 implicit telemetry ---
  const stepCount = task.steps.length;
  const usedHintSet = new Set(payload.usedHintStepIds);

  const stepDurationsMs =
    payload.stepDurationsMs && payload.stepDurationsMs.length === stepCount
      ? payload.stepDurationsMs.map((v) => Math.max(0, Math.round(Number.isFinite(v) ? v : 0)))
      : task.steps.map((s) =>
          Math.max(0, Math.round((payload.timeSpentPerStepSec[s.id] ?? 0) * 1000))
        );

  const hintClicksPerStep = task.steps.map((s, i) => {
    const raw =
      payload.hintClicksPerStep && payload.hintClicksPerStep.length === stepCount
        ? Math.max(0, Math.round(Number.isFinite(payload.hintClicksPerStep[i]!) ? payload.hintClicksPerStep[i]! : 0))
        : 0;
    return usedHintSet.has(s.id) ? Math.max(1, raw) : raw;
  });

  // Never store 0 for unclicked steps — NULL strictly distinguishes "never clicked hint"
  const hintTimeToClickMs: (number | null)[] = task.steps.map((_, i) => {
    if (hintClicksPerStep[i]! <= 0) return null;
    const raw =
      payload.hintTimeToClickMs && payload.hintTimeToClickMs.length === stepCount
        ? payload.hintTimeToClickMs[i]
        : null;
    if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
      return Math.round(raw);
    }
    return null;
  });

  const revisionCount = Math.max(0, Math.round(payload.revisionCount ?? 0));
  const offlineEventCount = Math.max(0, Math.round(payload.offlineEventCount ?? 0));
  const visibilityHiddenCount = Math.max(0, Math.round(payload.visibilityHiddenCount ?? 0));

  const dropoffStep =
    payload.status === "abandoned"
      ? task.steps.find((s) => s.id === payload.abandonedAtStepId)?.order ??
        payload.dropoffStep ??
        1
      : null;

  const rawHour = payload.abandonLocalHour;
  const abandonLocalHour =
    payload.status === "abandoned" &&
    typeof rawHour === "number" &&
    Number.isInteger(rawHour) &&
    rawHour >= 0 &&
    rawHour <= 23
      ? rawHour
      : null;

  const nowMs = Date.now();
  let latestPriorMs: number | null = null;
  for (const prev of priorUserAttempts) {
    if (prev.attemptId === payload.attemptId || prev.status === "in_progress") continue;
    const ts = Date.parse(prev.updatedAt ?? prev.syncedAt ?? prev.createdAt ?? "");
    if (Number.isFinite(ts) && ts <= nowMs) {
      if (latestPriorMs === null || ts > latestPriorMs) latestPriorMs = ts;
    }
  }
  const estimatedStartMs = nowMs - Math.max(0, payload.totalActiveSec) * 1000;
  const returnLatencySec =
    latestPriorMs !== null ? Math.max(0, Math.round((estimatedStartMs - latestPriorMs) / 1000)) : null;

  const exitReason = normalizeExitReason(payload.exitReason ?? payload.abandonReason);

  const draftAttempt: TaskAttempt = {
    attemptId: payload.attemptId,
    userId,
    taskId: task.id,
    taskVersion: task.version,
    status: payload.status,
    abandonedAtStepId: payload.abandonedAtStepId,
    abandonReason: payload.abandonReason,
    stepResponses: payload.stepResponses,
    usedHintStepIds: payload.usedHintStepIds,
    timeSpentPerStepSec: payload.timeSpentPerStepSec,
    totalActiveSec: payload.totalActiveSec,
    rubricCheckResults,
    calibrationResults,
    reflection: payload.reflection,
    selectedMicroNextStep: payload.selectedMicroNextStep,
    stepDurationsMs,
    hintClicksPerStep,
    hintTimeToClickMs,
    revisionCount,
    dropoffStep,
    returnLatencySec,
    offlineEventCount,
    visibilityHiddenCount,
    abandonLocalHour,
    recPolicy: payload.recPolicy ?? null,
    recPropensity: payload.recPropensity ?? null,
    nextStepChoice: payload.nextStepChoice ?? null,
    exitReason,
    frictionPolarChoice: payload.frictionPolarChoice ?? null,
    openedExtraExample: Boolean(payload.openedExtraExample),
    consequenceDwellSec: Math.max(0, Math.round(payload.consequenceDwellSec ?? 0)),
    syncedAt: new Date(nowMs).toISOString(),
  };

  const signals = evaluateScoringSignals(task, draftAttempt);
  const isLowConfidence =
    signals.confidence === "low_confidence" || isAttemptLowConfidence(task, draftAttempt);

  return {
    ok: true,
    attempt: {
      ...draftAttempt,
      lowConfidence: isLowConfidence,
      isLowConfidence,
      hintSeparation: signals.hintSignal === "potential_needs_foundation",
      softDisconfirmation: signals.abandonmentSignal === "soft_disconfirmation",
    },
  };
}

export function buildDebriefComparisonPayload(
  task: ExplorationTask,
  attempt: TaskAttempt,
  studentCode: string,
  unlockedAt: string
): DebriefComparisonPayload {
  const usedHints = new Set(attempt.usedHintStepIds);
  let matched = 0;
  let partial = 0;
  let missed = 0;
  let pendingOpenReview = 0;
  let tradeoffCount = 0;
  let gradedTotal = 0;

  const steps: DebriefStepComparison[] = task.steps.map((step) => {
    const resp = attempt.stepResponses[step.id] ?? null;
    const scoringMode = resolveStepScoringMode(step);
    const isOpen =
      step.inputType === "short_text" ||
      step.inputType === "offline_paper_confirm";
    const storedOutcome = attempt.calibrationResults[step.id] ?? null;
    const outcome =
      scoringMode === "tradeoff"
        ? null
        : isOpen
          ? storedOutcome
          : scoringMode === "effort_only"
            ? null
            : evaluateStructuredStep(step, resp);

    if (scoringMode === "tradeoff") {
      tradeoffCount++;
    } else if (scoringMode === "exact") {
      gradedTotal++;
      if (outcome === "matched") matched++;
      else if (outcome === "partial") partial++;
      else if (outcome === "missed") missed++;
    } else if (isOpen) {
      gradedTotal++;
      if (outcome === "matched") matched++;
      else if (outcome === "partial") partial++;
      else if (outcome === "missed") missed++;
      else pendingOpenReview++;
    }

    const debriefType = step.modelAnswer.debriefType ?? "standard";

    return {
      stepId: step.id,
      order: step.order,
      title: step.title,
      inputType: step.inputType,
      scoringMode,
      studentResponse: resp,
      studentResponseLabel: formatResponseLabel(step, resp),
      calibrationOutcome: outcome,
      usedHint: usedHints.has(step.id),
      modelAnswer: {
        debriefType,
        summary: step.modelAnswer.summary,
        exactValueLabel: debriefType === "tradeoff_map" ? undefined : formatExactValueLabel(step),
        expertReasoning: step.modelAnswer.expertReasoning,
        commonMistake: step.modelAnswer.commonMistake,
        ...(step.modelAnswer.rubricChecks ? { rubricChecks: step.modelAnswer.rubricChecks } : {}),
        ...(step.modelAnswer.valuePaths ? { valuePaths: step.modelAnswer.valuePaths } : {}),
        ...(step.modelAnswer.teacherDiscussionPrompt
          ? { teacherDiscussionPrompt: step.modelAnswer.teacherDiscussionPrompt }
          : {}),
      },
    };
  });

  const signals = evaluateScoringSignals(task, attempt);

  return {
    schemaVersion: 1,
    taskId: task.id,
    taskVersion: task.version,
    attemptId: attempt.attemptId,
    studentCode: normalizeStudentCodeServer(studentCode),
    gateStatus: "unlocked",
    unlockedAt,
    fetchedAt: new Date().toISOString(),
    steps,
    calibrationSummary: {
      matched,
      partial,
      missed,
      pendingOpenReview,
      tradeoffCount,
      total: gradedTotal,
    },
    hintSignalLabel: signals.hintSignalLabel,
    postTaskSummary: {
      disconfirmationInsight: task.postTaskLoop.disconfirmationInsight,
      microNextStep: task.postTaskLoop.microNextStep,
      pathwayBridge: task.postTaskLoop.pathwayBridge,
      parentSummarySnippet: task.postTaskLoop.parentSummarySnippet,
    },
  };
}

/**
 * Tra cuu trang thai cong doi chieu cua 1 hoc sinh cho 1 `taskId`.
 * KHONG tin `classId` tu client — luon lay tu ban ghi `students` theo `studentId`.
 */
export async function resolveStudentDebriefStatus(
  studentId: string,
  taskId: string
): Promise<DebriefStatusResponse> {
  try {
    const repo = getRepository();
    const student = await repo.getStudent(studentId);
    if (!student) return { ok: false, error: "unauthorized" };

    const task = await loadActiveExplorationTaskById(taskId);
    if (!task) return { ok: false, error: "task_not_found" };

    const attempts = await repo.listTaskAttemptsByUser(student.id);
    const completed =
      attempts.find(
        (a) => a.taskId === task.id && a.taskVersion === task.version && a.status === "completed"
      ) ?? null;

    if (!completed) {
      return {
        ok: true,
        status: "not_submitted",
        taskId: task.id,
        message: "Em cần nộp bài trước khi xem phần đối chiếu với cách làm của người làm nghề.",
        checkedAt: new Date().toISOString(),
      };
    }

    let gate = null;
    try {
      gate = await repo.getDebriefGate(student.classId, task.id);
    } catch (err) {
      // Neu migration 20261230 chua chay tren DB -> mac dinh KHOA (fail-closed, khong bao gio lo dap an).
      console.warn("[work-samples] getDebriefGate failed (fail-closed locked):", err);
      gate = null;
    }

    if (!gate || !gate.isUnlocked || !gate.unlockedAt) {
      return {
        ok: true,
        status: "locked",
        taskId: task.id,
        message:
          "Giáo viên chưa mở phần đối chiếu cho lớp mình. Khi thầy cô bấm Mở đối chiếu, em hãy nhấn “Kiểm tra trạng thái” nhé.",
        checkedAt: new Date().toISOString(),
      };
    }

    const debrief = buildDebriefComparisonPayload(
      task,
      completed,
      student.studentCode,
      gate.unlockedAt
    );
    return {
      ok: true,
      status: "unlocked",
      debrief,
    };
  } catch (err) {
    console.error("[work-samples] resolveStudentDebriefStatus failed:", err);
    return { ok: false, error: "server_error" };
  }
}

/**
 * Xay dung ban tom tat an toan cua `TaskAttempt` de gui xuong client truoc khi
 * giao vien mo cong: XOA `calibrationResults` de khong lo dung/sai cac buoc cau truc.
 */
export function redactAttemptForLockedClient(attempt: TaskAttempt): TaskAttempt {
  return {
    ...attempt,
    calibrationResults: {},
  };
}
