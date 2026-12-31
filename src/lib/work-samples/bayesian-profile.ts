import { DOMAINS } from "../domains";
import type { DomainCode, SurveyQuestion, SurveyResponse } from "../types";
import { computeAttemptVote } from "./attitude-engine";
import { evaluateScoringSignals } from "./engine";
import type { ExplorationTask, TaskAttempt } from "./types";

// ============================================================================
// ORTHOGONAL TWO-AXIS MEASUREMENT & BAYESIAN UPDATING (DS Architecture v2.0)
// ----------------------------------------------------------------------------
// Pure module (KHONG "server-only") — dung chung cho Server Components,
// Client Components, simulation va scripts/check-logic.ts.
//
// Nguyen tac:
//   - TUYET DOI KHONG gop `activity_logs` cu (3-5 phut) vao day.
//   - KHONG sua `src/lib/recommendation/scoring.ts` (giu nguyen v5).
//   - Tach 2 truc truc giao:
//       1) Interest Axis (0-100): Thurstonian/Luce MAP prior tu khao sat +
//          tin hieu tu nguyen quay lai nhanh (returnLatencySec <= 48h).
//       2) Friction Fit / Reality Check Axis: nhan chan doan tu TaskAttempt
//          (loc `low_confidence`, khong tru cung `soft_disconfirmation`,
//          bao ve `hint_separation`).
//   - Cap nhat hau nghiem Gaussian lien hop (Conjugate Empirical Bayes):
//       tau_post = 1/sigma0^2 + sum(tau_i)
//       sigma_post^2 = 1 / tau_post
//       mu_post = sigma_post^2 * (mu0/sigma0^2 + sum(tau_i * y_i))
// ============================================================================

export type InterestLevel = "high" | "low";
export type FrictionFitLevel = "high" | "low" | "untested";

export type FrictionDiagnosticTag =
  | "untested"
  | "high_fit"
  | "high_fit_needs_foundation"
  | "low_fit"
  | "soft_disconfirmed";

export type RealityCheckQuadrant =
  | "untested"
  | "deep_explore"
  | "recheck_expectation"
  | "hidden_potential"
  | "temporary_exclude";

export interface DomainPriorEstimate {
  domainCode: DomainCode;
  priorMean: number;
  priorVariance: number;
  interestScore: number;
}

export interface DomainTwoAxisProfile {
  domainCode: DomainCode;
  // Axis 1: Interest (0-100)
  priorMean: number;
  priorVariance: number;
  interestLatentMean: number;
  interestScore: number;
  interestLevel: InterestLevel;
  // Conjugate Bayesian Posterior
  posteriorMean: number;
  posteriorVariance: number;
  posteriorSd: number;
  posteriorScore: number;
  credibleInterval90: [number, number];
  // Axis 2: Friction Fit / Reality Check
  frictionFitLevel: FrictionFitLevel;
  diagnosticTag: FrictionDiagnosticTag;
  quadrant: RealityCheckQuadrant;
  quadrantLabel: string;
  teacherAlert: string | null;
  // Evidence counters
  totalAttempts: number;
  completedValidCount: number;
  lowConfidenceCount: number;
  hintSeparationCount: number;
  softDisconfirmationCount: number;
  neutralAbandonedCount: number;
  meanFrictionTolerance: number | null;
  meanPersistenceSec: number | null;
  meanObservedSignal: number | null;
}

export interface TwoAxisStudentProfile {
  domains: Record<DomainCode, DomainTwoAxisProfile>;
  domainList: DomainTwoAxisProfile[];
  surveyResponseCount: number;
  totalValidAttempts: number;
  totalLowConfidenceFiltered: number;
  totalHintSeparationCount: number;
  totalSoftDisconfirmationCount: number;
}

/** Do chinh xac quan sat cua 1 luot TaskAttempt hoan thanh hop le. */
export const COMPLETED_OBS_PRECISION = 1.25;
/** Do chinh xac quan sat cua 1 luot bo do co chu dich buoc 2-4 (MNAR soft disconfirmation). */
export const SOFT_DISCONFIRMATION_OBS_PRECISION = 0.55;
/** Tin hieu am cua soft disconfirmation tren thang an [-2, +2]. */
export const SOFT_DISCONFIRMATION_SIGNAL = -0.85;
/** Nguong tu nguyen quay lai nhanh (48 gio = 172,800 giay). */
export const VOLUNTARY_RETURN_WINDOW_SEC = 172_800;
/** Do chinh xac nhe cho hanh vi tu nguyen quay lai nhanh kem wouldTryAgain=true. */
export const VOLUNTARY_RETURN_PRECISION = 0.2;
export const VOLUNTARY_RETURN_SIGNAL = 0.6;
/** Nguong Interest Axis "Cao". */
export const INTEREST_HIGH_THRESHOLD = 55;
/** Nguong tin hieu Friction Fit "Cao". */
export const FRICTION_HIGH_THRESHOLD = 0.25;

export const QUADRANT_LABELS: Record<RealityCheckQuadrant, string> = {
  untested: "Chưa trải nghiệm sâu",
  deep_explore: "Ưu tiên khám phá sâu",
  recheck_expectation: "Kiểm tra lại (phân biệt thiếu kiến thức nền vs ảo tưởng nghề)",
  hidden_potential: "Tiềm năng ẩn (khuyến khích thử thêm)",
  temporary_exclude: "Loại trừ tạm thời",
};

export const DIAGNOSTIC_TAG_LABELS: Record<FrictionDiagnosticTag, string> = {
  untested: "Chưa có dữ liệu trải nghiệm",
  high_fit: "Hợp ma sát nghề",
  high_fit_needs_foundation: "Tố chất cao · Cần bồi đắp kiến thức nền",
  low_fit: "Chưa hợp ma sát thực tế",
  soft_disconfirmed: "Bỏ dở có chủ đích (tín hiệu mềm MNAR)",
};

const DOMAIN_CODES: DomainCode[] = DOMAINS.map((d) => d.code);
const K = DOMAIN_CODES.length;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * CDF cua phan phoi chuan tac N(0, 1) (Abramowitz & Stegun 7.1.26, sai so < 1.5e-7).
 */
export function normalCdf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const z = Math.abs(x) / Math.SQRT2;
  const p = 0.3275911;
  const t = 1 / (1 + p * z);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-z * z);
  return 0.5 * (1 + sign * erf);
}

/**
 * Nghich dao ma tran vuong nho (Gauss-Jordan, chon phan tu troi).
 * Dung cho Hessian 8x8 (duong xac dinh nho +I_8).
 */
function invertMatrix(m: number[][]): number[][] {
  const n = m.length;
  const a = m.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let pivotRow = c;
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(a[r]![c]!) > Math.abs(a[pivotRow]![c]!)) pivotRow = r;
    }
    const piv = a[pivotRow]![c]!;
    if (Math.abs(piv) < 1e-12) {
      throw new Error("Hessian matrix is singular");
    }
    [a[c], a[pivotRow]] = [a[pivotRow]!, a[c]!];
    for (let j = 0; j < 2 * n; j++) a[c]![j]! /= piv;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const factor = a[r]![c]!;
      if (factor !== 0) {
        for (let j = 0; j < 2 * n; j++) a[r]![j]! -= factor * a[c]![j]!;
      }
    }
  }
  return a.map((row) => row.slice(n));
}

function matVec(m: number[][], v: number[]): number[] {
  return m.map((row) => row.reduce((sum, x, j) => sum + x * v[j]!, 0));
}

/**
 * Uoc luong Prior Thurstonian / Luce MAP cho 1 hoc sinh tu cau tra loi khao sat.
 * - eta ~ N(0, I_8)
 * - p_o(eta) = softmax(w_o^T * eta)
 * - 10 vong Newton-Raphson; tra ve (mu_0, sigma_0^2) cho 8 nhom linh vuc.
 */
export function fitSingleStudentForcedChoicePrior(
  questions: SurveyQuestion[],
  responses: Pick<SurveyResponse, "questionId" | "optionId">[]
): Record<DomainCode, DomainPriorEstimate> {
  const defaultOut = () =>
    Object.fromEntries(
      DOMAIN_CODES.map((code) => [
        code,
        { domainCode: code, priorMean: 0, priorVariance: 1, interestScore: 50 },
      ])
    ) as Record<DomainCode, DomainPriorEstimate>;

  if (responses.length === 0 || questions.length === 0) {
    return defaultOut();
  }

  const responseByQ = new Map<string, string>();
  for (const r of responses) responseByQ.set(r.questionId, r.optionId);

  const items: { weights: number[][]; chosenIdx: number }[] = [];
  for (const q of questions) {
    if (q.active === false) continue;
    const chosenId = responseByQ.get(q.id);
    if (!chosenId) continue;
    const chosenIdx = q.options.findIndex((o) => o.id === chosenId);
    if (chosenIdx < 0) continue;
    const weights = q.options.map((o) =>
      DOMAIN_CODES.map((code) => o.domainWeights[code] ?? 0)
    );
    items.push({ weights, chosenIdx });
  }

  if (items.length === 0) {
    return defaultOut();
  }

  const eta = Array.from({ length: K }, () => 0);
  let lastH: number[][] = Array.from({ length: K }, (_, i) =>
    Array.from({ length: K }, (__, j) => (i === j ? 1 : 0))
  );

  for (let iter = 0; iter < 10; iter++) {
    const g = eta.map((v) => -v);
    const h: number[][] = Array.from({ length: K }, (_, i) =>
      Array.from({ length: K }, (__, j) => (i === j ? 1 : 0))
    );

    for (const item of items) {
      const utilities = item.weights.map((w) =>
        w.reduce((sum, wj, j) => sum + wj * eta[j]!, 0)
      );
      const maxU = Math.max(...utilities);
      const exps = utilities.map((u) => Math.exp(u - maxU));
      const sumExp = exps.reduce((a, b) => a + b, 0);
      const probs = exps.map((e) => e / sumExp);

      const wBar = Array.from({ length: K }, () => 0);
      item.weights.forEach((w, oi) => {
        const p = probs[oi]!;
        for (let j = 0; j < K; j++) wBar[j]! += p * w[j]!;
      });

      const wChosen = item.weights[item.chosenIdx]!;
      for (let j = 0; j < K; j++) g[j]! += wChosen[j]! - wBar[j]!;

      item.weights.forEach((w, oi) => {
        const p = probs[oi]!;
        for (let a = 0; a < K; a++) {
          const da = w[a]! - wBar[a]!;
          for (let b = 0; b < K; b++) {
            h[a]![b]! += p * da * (w[b]! - wBar[b]!);
          }
        }
      });
    }

    lastH = h;
    const step = matVec(invertMatrix(h), g);
    let maxStep = 0;
    for (let j = 0; j < K; j++) {
      const s = step[j]!;
      eta[j] = clamp(eta[j]! + s, -3.5, 3.5);
      if (Math.abs(s) > maxStep) maxStep = Math.abs(s);
    }
    if (maxStep < 1e-6) break;
  }

  const cov = invertMatrix(lastH);
  const out = {} as Record<DomainCode, DomainPriorEstimate>;
  DOMAIN_CODES.forEach((code, j) => {
    const mu = eta[j]!;
    const v = clamp(cov[j]![j]!, 0.08, 1.0);
    out[code] = {
      domainCode: code,
      priorMean: mu,
      priorVariance: v,
      interestScore: round1(100 * normalCdf(mu)),
    };
  });
  return out;
}

/**
 * Tinh mean thoi gian kien tri truoc khi bam goi y (giay) tren 1 TaskAttempt.
 * Chi dung cac buoc co `hintTimeToClickMs > 0` (bo qua null = khong bam goi y).
 */
export function attemptMeanPersistenceSec(attempt: TaskAttempt): number | null {
  const vals = (attempt.hintTimeToClickMs ?? []).filter(
    (v): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0
  );
  if (vals.length === 0) return null;
  const meanMs = vals.reduce((a, b) => a + b, 0) / vals.length;
  return round1(meanMs / 1000);
}

/**
 * Tinh ho so 2 truc truc giao (Interest Axis x Friction Fit Axis) va ma tran 2x2
 * Reality Check cho 1 hoc sinh, dung Bayesian Updating tren cac luot TaskAttempt hop le.
 */
export function computeTwoAxisProfile(params: {
  questions: SurveyQuestion[];
  responses: Pick<SurveyResponse, "questionId" | "optionId">[];
  tasks: ExplorationTask[];
  attempts: TaskAttempt[];
}): TwoAxisStudentProfile {
  const priors = fitSingleStudentForcedChoicePrior(params.questions, params.responses);
  const taskByKey = new Map<string, ExplorationTask>();
  const taskById = new Map<string, ExplorationTask>();
  for (const t of params.tasks) {
    taskByKey.set(`${t.id}@v${t.version}`, t);
    if (t.active || !taskById.has(t.id)) taskById.set(t.id, t);
  }

  const byDomain = new Map<DomainCode, TaskAttempt[]>();
  for (const code of DOMAIN_CODES) byDomain.set(code, []);
  for (const a of params.attempts) {
    if (a.status === "in_progress") continue;
    const task = taskByKey.get(`${a.taskId}@v${a.taskVersion}`) ?? taskById.get(a.taskId);
    if (!task) continue;
    byDomain.get(task.domainCode)!.push(a);
  }

  const domains = {} as Record<DomainCode, DomainTwoAxisProfile>;
  let totalValidAttempts = 0;
  let totalLowConfidenceFiltered = 0;
  let totalHintSeparationCount = 0;
  let totalSoftDisconfirmationCount = 0;

  for (const code of DOMAIN_CODES) {
    const prior = priors[code];
    const priorPrecision = 1 / prior.priorVariance;
    const domainAttempts = byDomain.get(code) ?? [];

    let obsPrecisionSum = 0;
    let obsWeightedSignalSum = 0;
    let returnPrecisionSum = 0;
    let returnWeightedSignalSum = 0;

    let completedValidCount = 0;
    let lowConfidenceCount = 0;
    let hintSeparationCount = 0;
    let softDisconfirmationCount = 0;
    let neutralAbandonedCount = 0;

    const frictionTols: number[] = [];
    const persistenceSecs: number[] = [];
    const signalsY: number[] = [];

    for (const a of domainAttempts) {
      const task = taskByKey.get(`${a.taskId}@v${a.taskVersion}`) ?? taskById.get(a.taskId);
      const computed = task ? evaluateScoringSignals(task, a) : null;

      const isLowConf =
        a.lowConfidence !== undefined || a.isLowConfidence !== undefined
          ? Boolean(a.lowConfidence || a.isLowConfidence)
          : computed?.confidence === "low_confidence";
      const isHintSep =
        a.hintSeparation !== undefined
          ? a.hintSeparation
          : computed?.hintSignal === "potential_needs_foundation";
      const isSoftDis =
        a.softDisconfirmation !== undefined
          ? a.softDisconfirmation
          : computed?.abandonmentSignal === "soft_disconfirmation";

      if (isLowConf) {
        lowConfidenceCount += 1;
        totalLowConfidenceFiltered += 1;
        // Loai tru hoan toan khoi cap nhat Bayesian (tau_i = 0)
        continue;
      }

      if (a.status === "abandoned") {
        if (isSoftDis) {
          softDisconfirmationCount += 1;
          totalSoftDisconfirmationCount += 1;
          totalValidAttempts += 1;
          obsPrecisionSum += SOFT_DISCONFIRMATION_OBS_PRECISION;
          obsWeightedSignalSum += SOFT_DISCONFIRMATION_OBS_PRECISION * SOFT_DISCONFIRMATION_SIGNAL;
          signalsY.push(SOFT_DISCONFIRMATION_SIGNAL);
        } else {
          // Bo o buoc 1 hoac ly do khach quan (het gio / mat mang) -> trung tinh / right-censored
          neutralAbandonedCount += 1;
        }
        continue;
      }

      if (a.status === "completed") {
        // Bai ngan 3-4 phut (dilemma / spot_flaw): dung computeAttemptVote() thay vi Likert reflection.
        // Ly do nhieu (met/ban/de kho hieu) hoac phieu = 0 duoc BO QUA, khong bom y = 0 (low_fit).
        if (task && task.format !== "deep") {
          const voteRes = computeAttemptVote(task, a);
          if (voteRes.vote === 0) {
            continue;
          }
          const QUICK_OBS_PRECISION = 0.5;
          const yQuick = voteRes.vote * 0.7;
          completedValidCount += 1;
          totalValidAttempts += 1;
          obsPrecisionSum += QUICK_OBS_PRECISION;
          obsWeightedSignalSum += QUICK_OBS_PRECISION * yQuick;
          signalsY.push(yQuick);

          if (
            typeof a.returnLatencySec === "number" &&
            a.returnLatencySec <= VOLUNTARY_RETURN_WINDOW_SEC &&
            voteRes.vote === 1
          ) {
            returnPrecisionSum += VOLUNTARY_RETURN_PRECISION;
            returnWeightedSignalSum += VOLUNTARY_RETURN_PRECISION * VOLUNTARY_RETURN_SIGNAL;
          }
          continue;
        }

        completedValidCount += 1;
        totalValidAttempts += 1;
        const tol = a.reflection?.frictionTolerance ?? 3;
        frictionTols.push(tol);

        const persist = attemptMeanPersistenceSec(a);
        if (persist !== null) persistenceSecs.push(persist);

        const yTol = (tol - 3) * 0.75; // [-1.5, +1.5]
        const yAgain =
          a.reflection?.wouldTryAgain === true
            ? 0.35
            : a.reflection?.wouldTryAgain === false
              ? -0.35
              : 0;

        let y = yTol + yAgain;
        if (isHintSep) {
          hintSeparationCount += 1;
          totalHintSeparationCount += 1;
          // Khong tru diem khi thieu kien thuc nen ma van kien tri hoan thanh tot & chiu ma sat cao
          y = Math.max(0.75, y);
        }

        obsPrecisionSum += COMPLETED_OBS_PRECISION;
        obsWeightedSignalSum += COMPLETED_OBS_PRECISION * y;
        signalsY.push(y);

        // Tin hieu tu nguyen quay lai nhanh kem y dinh thu tiep -> chi cap nhat nhe cho Interest Axis
        if (
          typeof a.returnLatencySec === "number" &&
          a.returnLatencySec <= VOLUNTARY_RETURN_WINDOW_SEC &&
          a.reflection?.wouldTryAgain === true
        ) {
          returnPrecisionSum += VOLUNTARY_RETURN_PRECISION;
          returnWeightedSignalSum += VOLUNTARY_RETURN_PRECISION * VOLUNTARY_RETURN_SIGNAL;
        }
      }
    }

    // Axis 1: Interest (Prior + voluntary quick return)
    const interestLatentMean =
      returnPrecisionSum > 0
        ? (priorPrecision * prior.priorMean + returnWeightedSignalSum) /
          (priorPrecision + returnPrecisionSum)
        : prior.priorMean;
    const interestScore = round1(100 * normalCdf(interestLatentMean));
    const interestLevel: InterestLevel =
      interestScore >= INTEREST_HIGH_THRESHOLD ? "high" : "low";

    // Conjugate Bayesian Posterior (uses valid TaskAttempt likelihood)
    const postPrecision = priorPrecision + obsPrecisionSum;
    const posteriorVariance = 1 / postPrecision;
    const posteriorSd = Math.sqrt(posteriorVariance);
    const posteriorMean =
      posteriorVariance * (priorPrecision * prior.priorMean + obsWeightedSignalSum);
    const posteriorScore = round1(100 * normalCdf(posteriorMean));
    const ciLo = round1(100 * normalCdf(posteriorMean - 1.645 * posteriorSd));
    const ciHi = round1(100 * normalCdf(posteriorMean + 1.645 * posteriorSd));

    // Axis 2: Friction Fit / Reality Check Matrix
    const informativeCount = completedValidCount + softDisconfirmationCount;
    const meanObservedSignal =
      signalsY.length > 0 ? signalsY.reduce((a, b) => a + b, 0) / signalsY.length : null;
    const meanFrictionTolerance =
      frictionTols.length > 0
        ? round1(frictionTols.reduce((a, b) => a + b, 0) / frictionTols.length)
        : null;
    const meanPersistenceSec =
      persistenceSecs.length > 0
        ? round1(persistenceSecs.reduce((a, b) => a + b, 0) / persistenceSecs.length)
        : null;

    let frictionFitLevel: FrictionFitLevel = "untested";
    let diagnosticTag: FrictionDiagnosticTag = "untested";
    let quadrant: RealityCheckQuadrant = "untested";
    let teacherAlert: string | null = null;

    if (informativeCount > 0 && meanObservedSignal !== null) {
      const frictionFitHigh = meanObservedSignal >= FRICTION_HIGH_THRESHOLD;
      frictionFitLevel = frictionFitHigh ? "high" : "low";

      if (frictionFitHigh && hintSeparationCount > 0) {
        diagnosticTag = "high_fit_needs_foundation";
      } else if (frictionFitHigh) {
        diagnosticTag = "high_fit";
      } else if (softDisconfirmationCount > 0 && completedValidCount === 0) {
        diagnosticTag = "soft_disconfirmed";
      } else {
        diagnosticTag = "low_fit";
      }

      if (interestLevel === "high" && frictionFitHigh) {
        quadrant = "deep_explore";
      } else if (interestLevel === "high" && !frictionFitHigh) {
        quadrant = "recheck_expectation";
      } else if (interestLevel === "low" && frictionFitHigh) {
        quadrant = "hidden_potential";
      } else {
        quadrant = "temporary_exclude";
      }

      if (hintSeparationCount > 0) {
        teacherAlert =
          "Tố chất cao nhưng thiếu kiến thức nền — cần bổ trợ thay vì khuyên đổi ngành.";
      } else if (quadrant === "recheck_expectation") {
        teacherAlert =
          "Hứng thú khảo sát cao nhưng chịu ma sát thực tế thấp — thầy cô nên trò chuyện để tách bỡ ngỡ ban đầu với kỳ vọng chưa sát nghề.";
      } else if (quadrant === "hidden_potential") {
        teacherAlert =
          "Khảo sát ban đầu thấp nhưng em làm tốt và hợp ma sát thực tế — gợi ý em thử thêm nhóm ngành này.";
      }
    }

    domains[code] = {
      domainCode: code,
      priorMean: prior.priorMean,
      priorVariance: prior.priorVariance,
      interestLatentMean,
      interestScore,
      interestLevel,
      posteriorMean,
      posteriorVariance,
      posteriorSd,
      posteriorScore,
      credibleInterval90: [ciLo, ciHi],
      frictionFitLevel,
      diagnosticTag,
      quadrant,
      quadrantLabel: QUADRANT_LABELS[quadrant],
      teacherAlert,
      totalAttempts: domainAttempts.length,
      completedValidCount,
      lowConfidenceCount,
      hintSeparationCount,
      softDisconfirmationCount,
      neutralAbandonedCount,
      meanFrictionTolerance,
      meanPersistenceSec,
      meanObservedSignal,
    };
  }

  return {
    domains,
    domainList: DOMAIN_CODES.map((code) => domains[code]),
    surveyResponseCount: params.responses.length,
    totalValidAttempts,
    totalLowConfidenceFiltered,
    totalHintSeparationCount,
    totalSoftDisconfirmationCount,
  };
}
