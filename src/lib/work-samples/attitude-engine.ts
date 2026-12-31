import { DOMAINS } from "../domains";
import type { DomainCode } from "../types";
import {
  CONTRASTING_DOMAINS,
  type DomainEvidenceStatus,
  type DomainEvidenceSummary,
  type EvidenceSource,
  type ExplorationTask,
  type NextStepChoice,
  type PairwiseComparison,
  type RecordedExitReason,
  type TaskAttempt,
  type TaskFormat,
  type TaskQualityAlert,
} from "./types";

// ============================================================================
// REVEALED-PREFERENCE ATTITUDE ENGINE (Spec v3.0)
// ----------------------------------------------------------------------------
// Logic THUAN (khong phu thuoc Next.js/Supabase), chay offline tren ca client
// lan server va kiem thu duoc bang scripts/check-logic.ts.
//
// 5 nguyen tac:
//   1) Hanh vi that > cham diem (`nextStepChoice` / bo ngang vi `mismatch_work_style`)
//   2) So sanh cap dinh ky (`pairwise`) sau moi 2 bai hoan thanh xuyen ngay
//   3) Tach loi bai / met / loi mang khoi "chua hop nghe" (ep ve 0)
//   4) Cau hoi mat trai 2 cuc rieng theo bai (`frictionPolarChoice`, yeu hon hanh vi)
//   5) Tin hieu don le luon la tin hieu yeu -> chi cap nhat 0-100 khi >= 2 nguon
//      bang chung khac nhau dong thuan cung chieu (trai chieu triet tieu ve 0).
// ============================================================================

export const QUICK_LOW_CONFIDENCE_MIN_SEC = 10;
export const DEEP_LOW_CONFIDENCE_MIN_SEC = 60;
export const DEEP_LOW_CONFIDENCE_MIN_STEP_SEC = 10;
export const PAIRWISE_INTERVAL_COMPLETED = 2;
export const PAIRWISE_UNCLEAR_COOLDOWN_DAYS = 7;
export const UNCLEAR_ALERT_MIN_COUNT = 2;
export const UNCLEAR_ALERT_MIN_RATE = 0.25;

export const EVIDENCE_STATUS_LABELS: Record<DomainEvidenceStatus, string> = {
  unexplored: "Chưa thử",
  weak_single: "Mới thử 1 lần",
  conflicting: "Đang cần thử thêm",
  confirmed_positive: "Đã lặp lại qua nhiều bài",
  confirmed_negative: "Có vẻ chưa hợp",
};

const NEUTRAL_EXIT_REASONS = new Set<string>([
  "prompt_too_long_or_unclear",
  "tired_or_busy",
  "technical_or_network_issue",
  "abandoned_unexpected",
  // Legacy neutral reasons
  "interrupted_or_no_time",
  "did_not_understand_prompt",
  "skipped_without_reason",
]);

const MISMATCH_EXIT_REASONS = new Set<string>([
  "mismatch_work_style",
  // Legacy reason kept neutral-to-soft only on deep abandon step >= 2
]);

function effectiveExitReason(attempt: TaskAttempt): string | null {
  return attempt.exitReason ?? attempt.abandonReason ?? null;
}

function isoDateKey(iso?: string | null): string {
  if (!iso) return "unknown";
  return iso.slice(0, 10);
}

/**
 * Kiem tra co lam au (`is_low_confidence`) theo dinh dang bai:
 * - `dilemma` / `spot_flaw`: tong thoi gian < 10s
 * - `deep`: tong thoi gian < 60s HOAC > 50% buoc < 10s
 */
export function isAttemptLowConfidence(
  task: Pick<ExplorationTask, "format"> & { steps: Pick<ExplorationTask["steps"][number], "id">[] },
  attempt: Pick<TaskAttempt, "status" | "totalActiveSec" | "timeSpentPerStepSec" | "isLowConfidence">
): boolean {
  if (attempt.status === "abandoned") return false;
  if (attempt.isLowConfidence) return true;
  if (task.format === "dilemma" || task.format === "spot_flaw") {
    return attempt.totalActiveSec < QUICK_LOW_CONFIDENCE_MIN_SEC;
  }
  if (attempt.totalActiveSec < DEEP_LOW_CONFIDENCE_MIN_SEC) return true;
  if (task.steps.length > 0) {
    const fastSteps = task.steps.filter(
      (s) => (attempt.timeSpentPerStepSec[s.id] ?? 0) < DEEP_LOW_CONFIDENCE_MIN_STEP_SEC
    ).length;
    if (fastSteps / task.steps.length > 0.5) return true;
  }
  return false;
}

export interface AttemptVote {
  vote: -1 | 0 | 1;
  source: TaskFormat;
  domainCode: DomainCode;
  isLowConfidence: boolean;
  reason: string;
}

/**
 * Quy 1 `TaskAttempt` thanh 1 phieu duy nhat cho dinh dang cua no (`+1` / `0` / `-1`):
 * 1) Luot low-confidence -> `0`
 * 2) Ly do met / ban / de kho hieu / loi mang / dong tab -> ep ve `0`
 * 3) Bo ngang giua chung vi `mismatch_work_style` -> `-1`
 * 4) Hanh vi that (`nextStepChoice`) uu tien hon `frictionPolarChoice` va dau vet thu dong:
 *      - `try_more_harder` -> `+1`
 *      - `switch_domain` / `stop_today` voi `mismatch_work_style` -> `-1`
 * 5) Neu khong co `nextStepChoice` (legacy `deep`) -> suy tu `reflection`
 * 6) Cuoi cung dung `frictionPolarChoice` lam tie-breaker yeu neu hanh vi chua ro.
 */
export function computeAttemptVote(
  task: Pick<ExplorationTask, "format" | "domainCode"> & { steps: Pick<ExplorationTask["steps"][number], "id" | "order">[] },
  attempt: TaskAttempt
): AttemptVote {
  const lowConf = isAttemptLowConfidence(task, attempt);
  if (lowConf) {
    return {
      vote: 0,
      source: task.format,
      domainCode: task.domainCode,
      isLowConfidence: true,
      reason: "low_confidence",
    };
  }

  const exit = effectiveExitReason(attempt);

  if (attempt.status === "abandoned") {
    if (exit && NEUTRAL_EXIT_REASONS.has(exit)) {
      return { vote: 0, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: `abandoned_${exit}` };
    }
    if (exit && MISMATCH_EXIT_REASONS.has(exit)) {
      return { vote: -1, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: "abandoned_mismatch" };
    }
    if (exit === "lost_interest_or_too_hard") {
      const stepOrder = task.steps.find((s) => s.id === attempt.abandonedAtStepId)?.order ?? 1;
      return {
        vote: stepOrder >= 2 ? -1 : 0,
        source: task.format,
        domainCode: task.domainCode,
        isLowConfidence: false,
        reason: stepOrder >= 2 ? "legacy_abandon_step2plus" : "legacy_abandon_step1",
      };
    }
    return { vote: 0, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: "abandoned_neutral" };
  }

  if (attempt.status !== "completed") {
    return { vote: 0, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: "in_progress" };
  }

  // Ly do met / ban / de kho hieu / loi mang luon ep ve 0 (khong lam ban tin hieu nghe)
  if (exit && NEUTRAL_EXIT_REASONS.has(exit)) {
    return {
      vote: 0,
      source: task.format,
      domainCode: task.domainCode,
      isLowConfidence: false,
      reason: `neutral_exit_${exit}`,
    };
  }

  // Hanh vi that uu tien cao nhat
  if (attempt.nextStepChoice === "try_more_harder") {
    return {
      vote: 1,
      source: task.format,
      domainCode: task.domainCode,
      isLowConfidence: false,
      reason: "behavior_try_more_harder",
    };
  }

  if (
    (attempt.nextStepChoice === "switch_domain" || attempt.nextStepChoice === "stop_today") &&
    exit &&
    MISMATCH_EXIT_REASONS.has(exit)
  ) {
    return {
      vote: -1,
      source: task.format,
      domainCode: task.domainCode,
      isLowConfidence: false,
      reason: `behavior_${attempt.nextStepChoice}_mismatch`,
    };
  }

  // Fallback legacy `deep` reflection neu chua co nextStepChoice
  if (!attempt.nextStepChoice && attempt.reflection) {
    if (attempt.reflection.wouldTryAgain && attempt.reflection.frictionTolerance >= 4) {
      return { vote: 1, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: "legacy_reflection_pos" };
    }
    if (!attempt.reflection.wouldTryAgain && attempt.reflection.frictionTolerance <= 2) {
      return { vote: -1, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: "legacy_reflection_neg" };
    }
  }

  // Tie-breaker yeu: cau hoi mat trai 2 cuc
  if (attempt.frictionPolarChoice === "positive") {
    return { vote: 1, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: "polar_positive" };
  }
  if (attempt.frictionPolarChoice === "negative") {
    return { vote: -1, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: "polar_negative" };
  }

  return { vote: 0, source: task.format, domainCode: task.domainCode, isLowConfidence: false, reason: "neutral" };
}

/**
 * Tinh so cai bang chung cho 8 nhom linh vuc voi CONG XAC NHAN KHAT KHE:
 * - Moi nguon (`dilemma`, `spot_flaw`, `deep`, `pairwise`) tong hop dau rieng (+ / - / 0).
 * - Neu co CA nguon duong VA nguon am -> `conflicting` (`netWeight = 0`, "Đang cần thử thêm").
 * - Chi khi >= 2 nguon KHAC NHAU dong thuan cung chieu moi qua cong cap nhat diem 0-100:
 *     - Khong co `deep` -> `netWeight = ±1`
 *     - Co `deep` dong thuan -> `netWeight = ±2`
 */
export function evaluateDomainEvidence(params: {
  tasks: (Pick<ExplorationTask, "id" | "format" | "domainCode"> & { steps: Pick<ExplorationTask["steps"][number], "id" | "order">[] })[];
  attempts: TaskAttempt[];
  pairwiseComparisons: PairwiseComparison[];
}): Record<DomainCode, DomainEvidenceSummary> {
  const taskById = new Map(params.tasks.map((t) => [t.id, t] as const));

  const perDomain = {} as Record<
    DomainCode,
    {
      sourceTotals: Map<EvidenceSource, number>;
      attemptCount: number;
      days: Set<string>;
      pairwiseWins: number;
      pairwiseLosses: number;
    }
  >;

  for (const d of DOMAINS) {
    perDomain[d.code] = {
      sourceTotals: new Map(),
      attemptCount: 0,
      days: new Set(),
      pairwiseWins: 0,
      pairwiseLosses: 0,
    };
  }

  for (const attempt of params.attempts) {
    if (attempt.status === "in_progress") continue;
    const task = taskById.get(attempt.taskId);
    if (!task) continue;
    const bucket = perDomain[task.domainCode];
    if (!bucket) continue;

    if (attempt.status === "completed") {
      bucket.attemptCount++;
      bucket.days.add(isoDateKey(attempt.createdAt ?? attempt.syncedAt));
    }

    const v = computeAttemptVote(task, attempt);
    if (v.vote !== 0) {
      bucket.sourceTotals.set(v.source, (bucket.sourceTotals.get(v.source) ?? 0) + v.vote);
    }
  }

  for (const cmp of params.pairwiseComparisons) {
    if (cmp.choice === "unclear") continue;
    const bucketA = perDomain[cmp.domainA];
    const bucketB = perDomain[cmp.domainB];
    if (!bucketA || !bucketB) continue;
    const deltaA = cmp.choice === "a" ? 1 : -1;
    const deltaB = -deltaA;
    bucketA.sourceTotals.set("pairwise", (bucketA.sourceTotals.get("pairwise") ?? 0) + deltaA);
    bucketB.sourceTotals.set("pairwise", (bucketB.sourceTotals.get("pairwise") ?? 0) + deltaB);
    if (deltaA > 0) {
      bucketA.pairwiseWins++;
      bucketB.pairwiseLosses++;
    } else {
      bucketB.pairwiseWins++;
      bucketA.pairwiseLosses++;
    }
  }

  const out = {} as Record<DomainCode, DomainEvidenceSummary>;
  for (const d of DOMAINS) {
    const b = perDomain[d.code];
    const positiveSources: EvidenceSource[] = [];
    const negativeSources: EvidenceSource[] = [];
    for (const [src, total] of b.sourceTotals.entries()) {
      if (total > 0) positiveSources.push(src);
      else if (total < 0) negativeSources.push(src);
    }

    let status: DomainEvidenceStatus;
    let netWeight = 0;

    if (positiveSources.length > 0 && negativeSources.length > 0) {
      status = "conflicting";
      netWeight = 0;
    } else if (positiveSources.length >= 2) {
      status = "confirmed_positive";
      netWeight = positiveSources.includes("deep") ? 2 : 1;
    } else if (negativeSources.length >= 2) {
      status = "confirmed_negative";
      netWeight = negativeSources.includes("deep") ? -2 : -1;
    } else if (positiveSources.length + negativeSources.length === 1 || b.attemptCount > 0) {
      status = "weak_single";
      netWeight = 0;
    } else {
      status = "unexplored";
      netWeight = 0;
    }

    out[d.code] = {
      domain: d.code,
      status,
      label: EVIDENCE_STATUS_LABELS[status],
      positiveSources,
      negativeSources,
      netWeight,
      attemptCount: b.attemptCount,
      distinctDays: b.days.size,
      pairwiseWins: b.pairwiseWins,
      pairwiseLosses: b.pairwiseLosses,
    };
  }

  return out;
}

/**
 * Bac thang dieu huong sau khi bam nut hanh dong that (da bo `slice`):
 * - `try_more_harder`: tu bat ky bai ngan -> NHAY THANG sang bai `deep` cung nhom (neu chua lam);
 *   neu `deep` da xong -> bai ngan con lai cung nhom; het sach -> goi y nhom lien quan gan nhat.
 * - `switch_domain`: uu tien nhom doi lap (`CONTRASTING_DOMAINS`).
 * - `stop_today`: tra ve `null`.
 */
export function resolveNextStepTarget<
  T extends Pick<ExplorationTask, "id" | "active" | "format" | "domainCode">
>(params: {
  currentTask: T;
  allTasks: T[];
  completedTaskIds: Set<string>;
  choice: NextStepChoice;
}): { task: T | null; reason: "same_domain_deep" | "same_domain_other" | "contrasting_domain" | "related_exhausted" | "stop" } {
  const { currentTask, allTasks, completedTaskIds, choice } = params;
  if (choice === "stop_today") return { task: null, reason: "stop" };

  const activeUncompleted = allTasks.filter(
    (t) => t.active && t.id !== currentTask.id && !completedTaskIds.has(t.id)
  );

  if (choice === "try_more_harder") {
    const deepSameDomain = activeUncompleted.find(
      (t) => t.domainCode === currentTask.domainCode && t.format === "deep"
    );
    if (deepSameDomain) return { task: deepSameDomain, reason: "same_domain_deep" };

    const otherSameDomain = activeUncompleted.find((t) => t.domainCode === currentTask.domainCode);
    if (otherSameDomain) return { task: otherSameDomain, reason: "same_domain_other" };

    const fallback = activeUncompleted[0] ?? null;
    return { task: fallback, reason: "related_exhausted" };
  }

  // switch_domain -> uu tien nhom doi lap, uu tien bai ngan de tiep tuc kham pha nhe nhang
  const contrasting = CONTRASTING_DOMAINS[currentTask.domainCode] ?? [];
  for (const domain of contrasting) {
    const quick = activeUncompleted.find((t) => t.domainCode === domain && t.format !== "deep");
    if (quick) return { task: quick, reason: "contrasting_domain" };
    const any = activeUncompleted.find((t) => t.domainCode === domain);
    if (any) return { task: any, reason: "contrasting_domain" };
  }

  const anyQuick = activeUncompleted.find((t) => t.domainCode !== currentTask.domainCode && t.format !== "deep");
  return { task: anyQuick ?? activeUncompleted[0] ?? null, reason: "contrasting_domain" };
}

export interface PendingPairwisePrompt {
  domainA: DomainCode;
  domainB: DomainCode;
  taskAId: string;
  taskBId: string;
  taskATitle: string;
  taskBTitle: string;
}

function pairKey(a: DomainCode, b: DomainCode): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

/**
 * Chon cap so sanh dinh ky xuyen ngay:
 * - Dem tich luy so bai hoan thanh hop le (khong low-confidence) tu sau lan so sanh gan nhat.
 * - Neu >= `PAIRWISE_INTERVAL_COMPLETED` bai va co >= 2 nhom khac nhau chua tung so cap
 *   (hoac da qua cooldown `PAIRWISE_UNCLEAR_COOLDOWN_DAYS` sau khi bam "Ca 2 deu chua ro")
 *   -> uu tien cap thuoc `CONTRASTING_DOMAINS`.
 */
export function selectPendingPairwisePrompt(params: {
  tasks: (Pick<ExplorationTask, "id" | "title" | "format" | "domainCode"> & { steps: Pick<ExplorationTask["steps"][number], "id">[] })[];
  attempts: TaskAttempt[];
  pairwiseComparisons: PairwiseComparison[];
  nowMs?: number;
}): PendingPairwisePrompt | null {
  const { tasks, attempts, pairwiseComparisons, nowMs = Date.now() } = params;
  const taskById = new Map(tasks.map((t) => [t.id, t] as const));

  const validCompleted = attempts
    .filter((a) => {
      if (a.status !== "completed") return false;
      const t = taskById.get(a.taskId);
      if (!t) return false;
      return !isAttemptLowConfidence(t, a);
    })
    .sort((a, b) => (b.createdAt ?? b.syncedAt ?? "").localeCompare(a.createdAt ?? a.syncedAt ?? ""));

  if (validCompleted.length < PAIRWISE_INTERVAL_COMPLETED) return null;

  const latestCmpTime = pairwiseComparisons.reduce<string>(
    (acc, c) => (c.createdAt > acc ? c.createdAt : acc),
    ""
  );
  const completedSinceLast = latestCmpTime
    ? validCompleted.filter((a) => (a.createdAt ?? a.syncedAt ?? "") > latestCmpTime).length
    : validCompleted.length;

  if (completedSinceLast < PAIRWISE_INTERVAL_COMPLETED) return null;

  const cooldownMs = PAIRWISE_UNCLEAR_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  const blockedPairs = new Set<string>();
  for (const c of pairwiseComparisons) {
    const key = pairKey(c.domainA, c.domainB);
    if (c.choice === "a" || c.choice === "b") {
      blockedPairs.add(key);
    } else if (c.choice === "unclear") {
      const t = Date.parse(c.createdAt);
      if (Number.isFinite(t) && nowMs - t < cooldownMs) {
        blockedPairs.add(key);
      }
    }
  }

  // Lay bai gan nhat cua tung nhom (theo thu tu moi nhat -> cu nhat)
  const latestByDomain: { domain: DomainCode; taskId: string; title: string }[] = [];
  const seen = new Set<DomainCode>();
  for (const a of validCompleted) {
    const t = taskById.get(a.taskId)!;
    if (seen.has(t.domainCode)) continue;
    seen.add(t.domainCode);
    latestByDomain.push({ domain: t.domainCode, taskId: t.id, title: t.title });
  }

  if (latestByDomain.length < 2) return null;

  // Uu tien cap thuoc CONTRASTING_DOMAINS trong cac nhom moi nhat
  let firstCandidate: PendingPairwisePrompt | null = null;
  for (let i = 0; i < latestByDomain.length; i++) {
    for (let j = i + 1; j < latestByDomain.length; j++) {
      const A = latestByDomain[i]!;
      const B = latestByDomain[j]!;
      if (blockedPairs.has(pairKey(A.domain, B.domain))) continue;
      const candidate: PendingPairwisePrompt = {
        domainA: A.domain,
        domainB: B.domain,
        taskAId: A.taskId,
        taskBId: B.taskId,
        taskATitle: A.title,
        taskBTitle: B.title,
      };
      if (!firstCandidate) firstCandidate = candidate;
      const isContrasting =
        (CONTRASTING_DOMAINS[A.domain] ?? []).includes(B.domain) ||
        (CONTRASTING_DOMAINS[B.domain] ?? []).includes(A.domain);
      if (isContrasting) return candidate;
    }
  }

  return firstCandidate;
}

/**
 * Tong hop canh bao chat luong bai cho giao vien: dem so luot chon
 * `prompt_too_long_or_unclear` (hoac ma cu `did_not_understand_prompt`).
 */
export function buildTaskQualityAlerts(
  tasks: Pick<ExplorationTask, "id" | "title" | "domainCode" | "format">[],
  attempts: TaskAttempt[]
): TaskQualityAlert[] {
  const stats = new Map<string, { total: number; unclear: number }>();
  for (const a of attempts) {
    if (a.status === "in_progress") continue;
    const s = stats.get(a.taskId) ?? { total: 0, unclear: 0 };
    s.total++;
    const reason = effectiveExitReason(a);
    if (reason === "prompt_too_long_or_unclear" || reason === "did_not_understand_prompt") {
      s.unclear++;
    }
    stats.set(a.taskId, s);
  }

  const alerts: TaskQualityAlert[] = [];
  for (const t of tasks) {
    const s = stats.get(t.id);
    if (!s || s.unclear === 0) continue;
    const rate = s.unclear / s.total;
    if (s.unclear >= UNCLEAR_ALERT_MIN_COUNT || (s.total >= 2 && rate >= UNCLEAR_ALERT_MIN_RATE)) {
      alerts.push({
        taskId: t.id,
        taskTitle: t.title,
        domainCode: t.domainCode,
        format: t.format,
        totalAttempts: s.total,
        unclearCount: s.unclear,
        unclearRate: Math.round(rate * 100) / 100,
      });
    }
  }

  return alerts.sort((a, b) => b.unclearCount - a.unclearCount || b.unclearRate - a.unclearRate);
}

/** Chuan hoa `exitReason` cho he thong khi luu DB. */
export function normalizeExitReason(raw?: string | null): RecordedExitReason | null {
  if (!raw) return null;
  if (
    raw === "mismatch_work_style" ||
    raw === "prompt_too_long_or_unclear" ||
    raw === "tired_or_busy" ||
    raw === "technical_or_network_issue" ||
    raw === "abandoned_unexpected"
  ) {
    return raw;
  }
  if (raw === "did_not_understand_prompt") return "prompt_too_long_or_unclear";
  if (raw === "interrupted_or_no_time") return "tired_or_busy";
  return null;
}
