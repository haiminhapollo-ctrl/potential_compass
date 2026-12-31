import { DOMAINS } from "../domains";
import type { DomainCode } from "../types";
import {
  CONTRASTING_DOMAINS,
  type CalibrationOutcome,
  type ExplorationTask,
  type InfoProbeResponseValue,
  type PlacedGridItem,
  type RubricCheck,
  type ScoringMode,
  type ScoringSignalsResult,
  type StepResponseValue,
  type TaskAttempt,
  type TaskStep,
} from "./types";

/** Xac dinh scoringMode mac dinh (tuong thich nguoc 100% voi cac bai v1). */
export function resolveStepScoringMode(step: Pick<TaskStep, "inputType" | "scoringMode">): ScoringMode {
  if (step.scoringMode) return step.scoringMode;
  if (
    step.inputType === "short_text" ||
    step.inputType === "offline_paper_confirm" ||
    step.inputType === "info_probe"
  ) {
    return "effort_only";
  }
  return "exact";
}

function isInfoProbeValue(value: StepResponseValue): value is InfoProbeResponseValue {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Array.isArray((value as InfoProbeResponseValue).selectedOptionIds) &&
    Array.isArray((value as InfoProbeResponseValue).unlockedBlockIds)
  );
}

function isPlacedGridItems(value: StepResponseValue): value is PlacedGridItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        Boolean(item) &&
        typeof item === "object" &&
        "itemId" in item &&
        typeof (item as PlacedGridItem).itemId === "string"
    )
  );
}

// ============================================================================
// HIGH-FRICTION WORK SAMPLES — Pure Offline-First Engine (Spec v2.0)
// ----------------------------------------------------------------------------
// 100% logic THUAN chay cuc bo tren trinh duyet/dien thoai (khong goi AI API,
// khong phu thuoc Next.js/Supabase):
//  1) Anti-spam guards truoc khi mo khoa `modelAnswer`.
//  2) Auto-check cho cac buoc cau truc (number_calc, single_choice, multi_select,
//     ordered_list).
//  3) Goi y `calibrationResults` tu `rubricChecks` cho buoc mo / giay nhap.
//  4) Danh gia `scoringSignals` (speed-click filter, hint separation,
//     abandonment weighting).
//  5) Goi y nhiem vu tiep theo theo cap ma sat doi lap (`contrastingDomainCodes`).
// ============================================================================

export const DEFAULT_SHORT_TEXT_MIN_CHARS = 35;
export const DEFAULT_PAPER_CONFIRM_MIN_SEC = 20;
export const SPEED_CLICK_MIN_TOTAL_SEC = 60;
export const SPEED_CLICK_MIN_STEP_SEC = 10;
export const HINT_POTENTIAL_LABEL = "Có tố chất nghề, cần bồi đắp kiến thức nền";

/**
 * Dem so ky tu co nghia cho `short_text`: bo khoang trang dau/cuoi va gop
 * moi chuoi khoang trang lap thanh 1 ky tu de tranh gian lan bang dau cach.
 */
export function meaningfulCharCount(text: string): number {
  return text.trim().replace(/\s+/g, " ").length;
}

export interface AntiSpamCheckResult {
  ok: boolean;
  reason?: string;
}

/**
 * Kiem tra nguong anti-spam toi thieu truoc khi mo khoa `modelAnswer`.
 */
export function checkAntiSpamGuard(
  step: Pick<
    TaskStep,
    "inputType" | "minChars" | "maxChars" | "minPaperConfirmSec" | "minProbes" | "maxProbes" | "options"
  >,
  response: StepResponseValue,
  timeSpentSec = 0
): AntiSpamCheckResult {
  switch (step.inputType) {
    case "short_text": {
      if (typeof response !== "string") {
        return { ok: false, reason: "Cần nhập câu trả lời dạng văn bản." };
      }
      const minChars = step.minChars ?? DEFAULT_SHORT_TEXT_MIN_CHARS;
      const count = meaningfulCharCount(response);
      if (count < minChars) {
        return {
          ok: false,
          reason: `Cần nhập tối thiểu ${minChars} ký tự có nghĩa (hiện có ${count}).`,
        };
      }
      if (step.maxChars !== undefined && count > step.maxChars) {
        return {
          ok: false,
          reason: `Câu trả lời vượt quá giới hạn ${step.maxChars} ký tự (hiện có ${count}).`,
        };
      }
      return { ok: true };
    }

    case "offline_paper_confirm": {
      if (response !== true) {
        return { ok: false, reason: "Cần xác nhận đã hoàn thành phác thảo trên giấy nháp." };
      }
      const minSec = step.minPaperConfirmSec ?? DEFAULT_PAPER_CONFIRM_MIN_SEC;
      if (timeSpentSec < minSec) {
        return {
          ok: false,
          reason: `Cần tối thiểu ${minSec} giây thực hiện trên giấy nháp trước khi đối chiếu.`,
        };
      }
      return { ok: true };
    }

    case "number_calc": {
      const parsed = parseFiniteNumber(response);
      if (parsed === null) {
        return { ok: false, reason: "Cần nhập một giá trị số hợp lệ." };
      }
      return { ok: true };
    }

    case "single_choice": {
      if (typeof response !== "string" || response.trim().length === 0) {
        return { ok: false, reason: "Cần chọn một phương án." };
      }
      if (step.options && !step.options.some((o) => o.id === response)) {
        return { ok: false, reason: "Phương án đã chọn không hợp lệ." };
      }
      return { ok: true };
    }

    case "multi_select": {
      if (!Array.isArray(response) || response.length === 0 || isPlacedGridItems(response)) {
        return { ok: false, reason: "Cần chọn ít nhất một phương án." };
      }
      if (step.options) {
        const validIds = new Set(step.options.map((o) => o.id));
        if (!response.every((id) => validIds.has(id))) {
          return { ok: false, reason: "Có phương án không hợp lệ trong danh sách đã chọn." };
        }
      }
      return { ok: true };
    }

    case "ordered_list": {
      if (!Array.isArray(response) || response.length === 0 || isPlacedGridItems(response)) {
        return { ok: false, reason: "Cần sắp xếp thứ tự các mục." };
      }
      if (step.options) {
        const expected = new Set(step.options.map((o) => o.id));
        const actual = new Set(response);
        if (response.length !== step.options.length || actual.size !== expected.size) {
          return { ok: false, reason: "Cần sắp xếp đầy đủ và không trùng lặp tất cả các mục." };
        }
        for (const id of actual) {
          if (!expected.has(id)) {
            return { ok: false, reason: "Danh sách sắp xếp chứa mục không hợp lệ." };
          }
        }
      }
      return { ok: true };
    }

    case "info_probe": {
      if (!isInfoProbeValue(response)) {
        return { ok: false, reason: "Cần chọn điểm kiểm tra và bấm Thực hiện kiểm tra." };
      }
      const minP = step.minProbes ?? 1;
      const maxP = step.maxProbes ?? step.options?.length ?? minP;
      const count = response.selectedOptionIds.length;
      if (count < minP) {
        return { ok: false, reason: `Cần chọn tối thiểu ${minP} mục kiểm tra (hiện có ${count}).` };
      }
      if (count > maxP) {
        return { ok: false, reason: `Chỉ được chọn tối đa ${maxP} mục kiểm tra.` };
      }
      if (step.options) {
        const validIds = new Set(step.options.map((o) => o.id));
        if (!response.selectedOptionIds.every((id) => validIds.has(id))) {
          return { ok: false, reason: "Có mục kiểm tra không hợp lệ." };
        }
      }
      return { ok: true };
    }

    case "spatial_grid": {
      if (isPlacedGridItems(response)) {
        if (response.length === 0) {
          return { ok: false, reason: "Cần đặt ít nhất một vật lên sơ đồ." };
        }
        return { ok: true };
      }
      if (Array.isArray(response) && response.length > 0) {
        return { ok: true };
      }
      return { ok: false, reason: "Cần thao tác trên sơ đồ lưới trước khi tiếp tục." };
    }
  }
}

export function canUnlockModelAnswer(
  step: TaskStep,
  response: StepResponseValue,
  timeSpentSec = 0
): boolean {
  return checkAntiSpamGuard(step, response, timeSpentSec).ok;
}

function parseFiniteNumber(value: StepResponseValue): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const normalized = value.trim().replace(",", ".");
    if (normalized.length === 0) return null;
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * Tu dong cham cac buoc `scoringMode === "exact"`.
 * Tra ve `null` cho `tradeoff`, `effort_only`, buoc mo, `info_probe`, va `place_items`.
 */
export function evaluateStructuredStep(
  step: TaskStep,
  response: StepResponseValue
): CalibrationOutcome | null {
  const mode = resolveStepScoringMode(step);
  if (mode === "tradeoff" || mode === "effort_only") return null;

  const exact = step.modelAnswer.exactValue;

  switch (step.inputType) {
    case "short_text":
    case "offline_paper_confirm":
    case "info_probe":
      return null;

    case "spatial_grid": {
      if (!Array.isArray(exact) || !Array.isArray(response) || isPlacedGridItems(response)) {
        return null;
      }
      if (exact.length === response.length && exact.every((v, i) => v === response[i])) {
        return "matched";
      }
      const inPlace = exact.reduce((acc, v, i) => acc + (response[i] === v ? 1 : 0), 0);
      return inPlace > 0 ? "partial" : "missed";
    }

    case "single_choice": {
      if (typeof exact !== "string" || typeof response !== "string") return "missed";
      return response === exact ? "matched" : "missed";
    }

    case "number_calc": {
      const actual = parseFiniteNumber(response);
      if (typeof exact !== "number" || actual === null) return "missed";
      const tolerance = step.modelAnswer.tolerance ?? 0;
      return Math.abs(actual - exact) <= tolerance ? "matched" : "missed";
    }

    case "multi_select": {
      if (!Array.isArray(exact) || !Array.isArray(response) || !response.every((v) => typeof v === "string")) {
        return "missed";
      }
      const expectedSet = new Set(exact);
      const actualSet = new Set(response);
      let correctCount = 0;
      let wrongCount = 0;
      for (const id of actualSet) {
        if (expectedSet.has(id)) correctCount++;
        else wrongCount++;
      }
      if (correctCount === expectedSet.size && wrongCount === 0) return "matched";
      if (correctCount > 0) return "partial";
      return "missed";
    }

    case "ordered_list": {
      if (
        !Array.isArray(exact) ||
        !Array.isArray(response) ||
        exact.length === 0 ||
        !response.every((v) => typeof v === "string")
      ) {
        return "missed";
      }
      if (exact.length === response.length && exact.every((v, i) => v === response[i])) {
        return "matched";
      }
      const inPlaceCount = exact.reduce((acc, v, i) => acc + (response[i] === v ? 1 : 0), 0);
      return inPlaceCount > 0 ? "partial" : "missed";
    }
  }
}

export interface RubricCalibrationSuggestion {
  /** Chi true khi hoc sinh da tick du Co/Khong cho moi tieu chi rubric. */
  complete: boolean;
  suggested: CalibrationOutcome | null;
  passedCount: number;
  totalCount: number;
}

/**
 * Tinh goi y `calibrationResults` tu `rubricChecks` (Spec v2.0):
 * - Dat het = `matched`
 * - Dat >= 1 (nhung chua het) = `partial`
 * - Dat 0 = `missed`
 * Neu chua tick du tat ca tieu chi, tra ve `complete: false, suggested: null`.
 */
export function suggestCalibrationFromRubric(
  rubricChecks: RubricCheck[],
  checkResults: Record<string, boolean>
): RubricCalibrationSuggestion {
  const totalCount = rubricChecks.length;
  if (totalCount === 0) {
    return { complete: true, suggested: null, passedCount: 0, totalCount: 0 };
  }

  let passedCount = 0;
  for (const rc of rubricChecks) {
    const val = checkResults[rc.id];
    if (typeof val !== "boolean") {
      return { complete: false, suggested: null, passedCount, totalCount };
    }
    if (val) passedCount++;
  }

  let suggested: CalibrationOutcome;
  if (passedCount === totalCount) {
    suggested = "matched";
  } else if (passedCount >= 1) {
    suggested = "partial";
  } else {
    suggested = "missed";
  }

  return { complete: true, suggested, passedCount, totalCount };
}

/**
 * Danh gia 3 quy tac trong `scoringSignals` (Spec v2.0):
 * 1) `speedClickFilter`: totalActiveSec < 60 hoac > 50% so buoc < 10s -> `low_confidence`.
 * 2) `hintSeparation`: dung hint + hoan thanh tot + frictionTolerance >= 4 -> nhan to chat.
 * 3) `abandonmentWeighting`: bo o buoc 1 hoac ly do khach quan -> trung tinh;
 *    bo o buoc 2-4 kem `lost_interest_or_too_hard` -> `soft_disconfirmation`.
 */
export function evaluateScoringSignals(
  task: ExplorationTask,
  attempt: TaskAttempt
): ScoringSignalsResult {
  const speedClickReasons: string[] = [];

  // Tong hop calibrationResults tren cac buoc co cham diem (loai tru buoc `tradeoff`)
  let matched = 0;
  let partial = 0;
  let missed = 0;
  let total = 0;
  for (const step of task.steps) {
    if (resolveStepScoringMode(step) === "tradeoff") continue;
    total++;
    const outcome = attempt.calibrationResults[step.id];
    if (outcome === "matched") matched++;
    else if (outcome === "partial") partial++;
    else if (outcome === "missed") missed++;
  }

  // 1) Speed-click filter (ap dung cho luot hoan thanh de khong lam lech ho so)
  // Bai ngan 3-4 phut (dilemma / spot_flaw, 1 buoc) dung nguong 10s thay vi 60s cua bai deep.
  const isQuickTask = task.format === "dilemma" || task.format === "spot_flaw";
  const minTotalSec = isQuickTask ? 10 : SPEED_CLICK_MIN_TOTAL_SEC;
  if (attempt.status === "completed") {
    if (attempt.totalActiveSec < minTotalSec) {
      speedClickReasons.push(
        `totalActiveSec (${attempt.totalActiveSec}s) < ${minTotalSec}s`
      );
    }
    const allStepCount = task.steps.length;
    if (!isQuickTask && allStepCount > 0) {
      const fastSteps = task.steps.filter(
        (step) => (attempt.timeSpentPerStepSec[step.id] ?? 0) < SPEED_CLICK_MIN_STEP_SEC
      ).length;
      if (fastSteps / allStepCount > 0.5) {
        speedClickReasons.push(
          `${fastSteps}/${allStepCount} bước (>50%) có thời gian < ${SPEED_CLICK_MIN_STEP_SEC}s`
        );
      }
    }
  }
  const confidence = speedClickReasons.length > 0 ? "low_confidence" : "normal";

  // 2) Hint separation: tach thieu kien thuc nen voi khong hop ma sat nghe
  const completedWell =
    total > 0 && matched >= 1 && matched + partial >= Math.ceil(total / 2);
  const usedHint = attempt.usedHintStepIds.length > 0;
  const highFrictionTolerance = (attempt.reflection?.frictionTolerance ?? 0) >= 4;
  const qualifiesForHintSeparation =
    attempt.status === "completed" &&
    confidence === "normal" &&
    usedHint &&
    completedWell &&
    highFrictionTolerance;

  const hintSignal = qualifiesForHintSeparation ? "potential_needs_foundation" : "none";
  const hintSignalLabel = qualifiesForHintSeparation ? HINT_POTENTIAL_LABEL : null;

  // 3) Abandonment weighting (ho tro ca 4 ma ly do moi lan ma cu)
  let abandonmentSignal: ScoringSignalsResult["abandonmentSignal"] = "none";
  if (attempt.status === "abandoned") {
    const abandonedStep = task.steps.find((s) => s.id === attempt.abandonedAtStepId);
    const stepOrder = abandonedStep?.order ?? 1;
    const reason = attempt.exitReason ?? attempt.abandonReason;
    const isObjectiveOrTaskIssue =
      reason === "interrupted_or_no_time" ||
      reason === "technical_or_network_issue" ||
      reason === "tired_or_busy" ||
      reason === "prompt_too_long_or_unclear" ||
      reason === "did_not_understand_prompt" ||
      reason === "abandoned_unexpected";

    if (reason === "mismatch_work_style") {
      abandonmentSignal = "soft_disconfirmation";
    } else if (stepOrder <= 1 || isObjectiveOrTaskIssue) {
      abandonmentSignal = "neutral";
    } else if (stepOrder >= 2 && reason === "lost_interest_or_too_hard") {
      abandonmentSignal = "soft_disconfirmation";
    } else {
      abandonmentSignal = "neutral";
    }
  }

  return {
    confidence,
    speedClickReasons,
    hintSignal,
    hintSignalLabel,
    abandonmentSignal,
    calibrationSummary: { matched, partial, missed, total },
  };
}

/**
 * Goi y nhiem vu tiep theo theo cap ma sat doi lap (`contrastingDomainCodes`)
 * de hoc sinh so sanh cam giac tuong doi giua cac kieu lam viec.
 */
export function recommendContrastingTasks<
  T extends Pick<ExplorationTask, "id" | "active" | "domainCode">
>(
  currentDomain: DomainCode,
  availableTasks: T[],
  completedTaskIds: Set<string> = new Set()
): T[] {
  const contrasting = CONTRASTING_DOMAINS[currentDomain] ?? [];
  const active = availableTasks.filter((t) => t.active && !completedTaskIds.has(t.id));

  const prioritized: T[] = [];
  for (const domain of contrasting) {
    for (const task of active) {
      if (task.domainCode === domain) prioritized.push(task);
    }
  }
  return prioritized;
}

/**
 * Kiem tra toan ven dinh nghia ExplorationTask truoc khi seed / CI.
 */
export function validateExplorationTask(task: ExplorationTask): string[] {
  const errors: string[] = [];
  const domain = DOMAINS.find((d) => d.code === task.domainCode);

  if (!task.id.trim()) errors.push("task.id không được rỗng");
  if (!Number.isInteger(task.version) || task.version < 1) {
    errors.push(`task ${task.id}: version phải là số nguyên >= 1`);
  }
  if (!domain) {
    errors.push(`task ${task.id}: domainCode "${task.domainCode}" không tồn tại trong DOMAINS`);
  } else {
    const expectedTrack = domain.academicOnly ? "academic_only" : "shared";
    if (task.track !== expectedTrack) {
      errors.push(
        `task ${task.id}: track="${task.track}" không khớp academicOnly=${domain.academicOnly} của ${domain.code}`
      );
    }
  }
  if (task.format !== "dilemma" && task.format !== "spot_flaw" && task.format !== "deep") {
    errors.push(`task ${task.id}: format "${String(task.format)}" phải là dilemma, spot_flaw hoặc deep`);
  }
  if (
    !task.frictionPolarChoices ||
    !task.frictionPolarChoices.positiveLabel?.trim() ||
    !task.frictionPolarChoices.negativeLabel?.trim()
  ) {
    errors.push(`task ${task.id}: bắt buộc phải khai báo frictionPolarChoices (positiveLabel & negativeLabel)`);
  }
  if (
    task.domainCode === "SUC_KHOE_CONG_DONG" &&
    (!task.safetyDisclaimer || task.safetyDisclaimer.trim().length === 0)
  ) {
    errors.push(`task ${task.id}: nhóm Y tế bắt buộc phải có safetyDisclaimer`);
  }
  if (task.format === "deep") {
    if (task.steps.length < 3 || task.steps.length > 4) {
      errors.push(`task ${task.id}: bài deep nên có 3-4 bước (thực tế: ${task.steps.length})`);
    }
  } else {
    if (task.steps.length < 1 || task.steps.length > 2) {
      errors.push(`task ${task.id}: bài ngắn ${task.format} nên có 1-2 bước (thực tế: ${task.steps.length})`);
    }
    const firstStep = task.steps[0];
    if (!firstStep || firstStep.inputType !== "single_choice" || !firstStep.options || firstStep.options.length < 2) {
      errors.push(`task ${task.id}: bài ngắn ${task.format} phải có bước 1 dạng single_choice (>=2 lựa chọn)`);
    } else {
      for (const opt of firstStep.options) {
        const fb = task.optionFeedback?.[opt.id];
        if (!fb || !fb.headline.trim() || !fb.consequence.trim() || !fb.tradeOff.trim()) {
          errors.push(`task ${task.id}: thiếu optionFeedback đầy đủ cho phương án "${opt.id}"`);
        }
      }
    }
  }

  const dataBlockIds = new Set(task.dataBlocks.map((b) => b.id).filter(Boolean));
  const seenStepIds = new Set<string>();
  for (const [idx, step] of task.steps.entries()) {
    if (seenStepIds.has(step.id)) errors.push(`task ${task.id}: trùng step.id "${step.id}"`);
    seenStepIds.add(step.id);
    if (step.order !== idx + 1) {
      errors.push(`task ${task.id}: step "${step.id}" có order=${step.order}, kỳ vọng ${idx + 1}`);
    }
    if (
      (step.inputType === "short_text" || step.inputType === "offline_paper_confirm") &&
      (!step.modelAnswer.rubricChecks || step.modelAnswer.rubricChecks.length === 0)
    ) {
      errors.push(`task ${task.id}: bước mở "${step.id}" bắt buộc phải có rubricChecks`);
    }
    if (step.inputType === "info_probe") {
      if (!step.options || step.options.length === 0) {
        errors.push(`task ${task.id}: info_probe "${step.id}" phải có options`);
      } else {
        for (const opt of step.options) {
          if (opt.unlocksBlockId && !dataBlockIds.has(opt.unlocksBlockId)) {
            errors.push(
              `task ${task.id}: option "${opt.id}" tham chiếu unlocksBlockId "${opt.unlocksBlockId}" không tồn tại`
            );
          }
        }
      }
    }
    if (
      resolveStepScoringMode(step) === "tradeoff" &&
      step.modelAnswer.debriefType === "tradeoff_map" &&
      (!step.modelAnswer.valuePaths || step.modelAnswer.valuePaths.length === 0)
    ) {
      errors.push(`task ${task.id}: tradeoff_map "${step.id}" bắt buộc phải có valuePaths`);
    }
  }

  for (const contrast of task.contrastingDomainCodes) {
    if (!DOMAINS.some((d) => d.code === contrast)) {
      errors.push(`task ${task.id}: contrastingDomainCode "${contrast}" không hợp lệ`);
    }
  }

  return errors;
}
