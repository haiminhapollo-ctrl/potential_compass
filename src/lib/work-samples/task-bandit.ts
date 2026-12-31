import type { DomainCode } from "../types";
import {
  COMPLETED_OBS_PRECISION,
  type TwoAxisStudentProfile,
} from "./bayesian-profile";
import { CONTRASTING_DOMAINS, type ExplorationTask } from "./types";

// ============================================================================
// INFORMATION-GAIN MULTI-ARMED BANDIT FOR WORK SAMPLES (DS Architecture v2.0)
// ----------------------------------------------------------------------------
// Pure module (KHONG "server-only").
// Muc tieu: toi da hoa Information Gain (giam sigma_post^2) tren 8 nhom nganh
// thay vi chi dung luat cung `recommendContrastingTasks`.
//
// Ho tro 3 chinh sach qua `NEXT_PUBLIC_WS_REC_POLICY`:
//   - "thompson"    : Thompson Sampling tren Gaussian Posterior + IG bonus
//   - "ucb"         : Upper Confidence Bound (mu_post + 1.28*sd + 0.75*IG)
//   - "contrasting" : Luat doi lap cu (de rollback / baseline A/B)
//
// Moi goi y tra kem `propensity` trong (0, 1] (tong = 1 tren tap ung vien)
// de phuc vu danh gia ngoai tuyen (IPS / Doubly Robust OPE).
// ============================================================================

export type WorkSampleRecPolicy = "thompson" | "ucb" | "contrasting";

export interface RankedExplorationTask<
  T extends Pick<ExplorationTask, "id" | "active" | "domainCode"> = ExplorationTask
> {
  task: T;
  policy: WorkSampleRecPolicy;
  propensity: number;
  expectedInfoGainBits: number;
  posteriorMean: number;
  posteriorVariance: number;
  score: number;
  rank: number;
  reasonLabel: string;
}

const THOMPSON_DRAWS = 400;
const LAPLACE_MIX = 0.05;
const EPSILON_GREEDY = 0.15;

export function resolveWorkSampleRecPolicy(
  envValue: string | undefined = process.env.NEXT_PUBLIC_WS_REC_POLICY
): WorkSampleRecPolicy {
  const normalized = (envValue ?? "").trim().toLowerCase();
  if (normalized === "ucb") return "ucb";
  if (normalized === "contrasting") return "contrasting";
  return "thompson";
}

/** Hash FNV-1a 32-bit -> seed xac dinh cho PRNG. */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 deterministic PRNG in [0, 1). */
function createPrng(seedKey: string): () => number {
  let a = hashString(seedKey) || 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleStandardNormal(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Luong thong tin ky vong (bits) khi them 1 quan sat moi vao nhom nganh co phuong sai v. */
export function expectedInfoGainBits(
  posteriorVariance: number,
  obsPrecision = COMPLETED_OBS_PRECISION
): number {
  return 0.5 * Math.log2(1 + obsPrecision * Math.max(0, posteriorVariance));
}

function buildReasonLabel(posteriorVariance: number, policy: WorkSampleRecPolicy): string {
  if (policy === "contrasting") {
    return "Gợi ý đối lập · Giúp so sánh cảm giác làm nghề";
  }
  if (posteriorVariance >= 0.45) {
    return "Gợi ý ưu tiên · Giúp làm rõ nhóm ngành còn ít dữ liệu";
  }
  return "Gợi ý phù hợp · Giúp kiểm chứng sâu hơn";
}

export function rankNextExplorationTasks<
  T extends Pick<ExplorationTask, "id" | "active" | "domainCode"> & { format?: ExplorationTask["format"] }
>(params: {
  policy?: WorkSampleRecPolicy;
  twoAxisProfile: TwoAxisStudentProfile;
  availableTasks: T[];
  completedTaskIds?: Set<string>;
  currentDomainCode?: DomainCode | null;
  seedKey: string;
}): RankedExplorationTask<T>[] {
  const policy = params.policy ?? resolveWorkSampleRecPolicy();
  const completed = params.completedTaskIds ?? new Set<string>();
  const allUncompleted = params.availableTasks.filter((t) => t.active && !completed.has(t.id));
  const quickUncompleted = allUncompleted.filter(
    (t) => t.format === "dilemma" || t.format === "spot_flaw"
  );
  // Uu tien toan bo bai ngan 3-4 phut chua lam o moi nhom nghe truoc; lam het moi goi y bai deep.
  const candidates = quickUncompleted.length > 0 ? quickUncompleted : allUncompleted;
  const n = candidates.length;
  if (n === 0) return [];

  const meta = candidates.map((task) => {
    const dp = params.twoAxisProfile.domains[task.domainCode];
    const posteriorMean = dp?.posteriorMean ?? 0;
    const posteriorVariance = dp?.posteriorVariance ?? 1;
    const ig = expectedInfoGainBits(posteriorVariance);
    return { task, posteriorMean, posteriorVariance, ig };
  });

  if (policy === "thompson") {
    const rng = createPrng(`ts:${params.seedKey}`);
    const wins = Array.from({ length: n }, () => 0);

    for (let m = 0; m < THOMPSON_DRAWS; m++) {
      let bestIdx = 0;
      let bestDraw = -Infinity;
      for (let i = 0; i < n; i++) {
        const c = meta[i]!;
        const draw = c.posteriorMean + Math.sqrt(c.posteriorVariance) * sampleStandardNormal(rng) + 0.35 * c.ig;
        if (draw > bestDraw) {
          bestDraw = draw;
          bestIdx = i;
        }
      }
      wins[bestIdx] = wins[bestIdx]! + 1;
    }

    const denom = (1 + LAPLACE_MIX) * THOMPSON_DRAWS;
    const propensities = wins.map((w) => (w + (LAPLACE_MIX * THOMPSON_DRAWS) / n) / denom);

    // Chon task dau tien bang deterministic categorical draw tu propensity
    const pickU = rng();
    let cum = 0;
    let chosenIdx = 0;
    for (let i = 0; i < n; i++) {
      cum += propensities[i]!;
      if (pickU <= cum) {
        chosenIdx = i;
        break;
      }
    }

    const entries = meta.map((c, i) => ({
      ...c,
      propensity: propensities[i]!,
      score: propensities[i]!,
      isChosen: i === chosenIdx,
    }));

    entries.sort((a, b) => {
      if (a.isChosen !== b.isChosen) return a.isChosen ? -1 : 1;
      return b.propensity - a.propensity || a.task.id.localeCompare(b.task.id);
    });

    return entries.map((e, idx) => ({
      task: e.task,
      policy,
      propensity: e.propensity,
      expectedInfoGainBits: e.ig,
      posteriorMean: e.posteriorMean,
      posteriorVariance: e.posteriorVariance,
      score: e.score,
      rank: idx + 1,
      reasonLabel: buildReasonLabel(e.posteriorVariance, policy),
    }));
  }

  if (policy === "ucb") {
    const scored = meta.map((c) => ({
      ...c,
      score: c.posteriorMean + 1.28 * Math.sqrt(c.posteriorVariance) + 0.75 * c.ig,
    }));
    scored.sort((a, b) => b.score - a.score || a.task.id.localeCompare(b.task.id));
    return scored.map((e, idx) => ({
      task: e.task,
      policy,
      propensity: idx === 0 ? 1 - EPSILON_GREEDY + EPSILON_GREEDY / n : EPSILON_GREEDY / n,
      expectedInfoGainBits: e.ig,
      posteriorMean: e.posteriorMean,
      posteriorVariance: e.posteriorVariance,
      score: e.score,
      rank: idx + 1,
      reasonLabel: buildReasonLabel(e.posteriorVariance, policy),
    }));
  }

  // "contrasting" baseline policy
  const contrastingSet = params.currentDomainCode
    ? CONTRASTING_DOMAINS[params.currentDomainCode] ?? []
    : [];
  const scored = meta.map((c) => {
    const contrastIdx = contrastingSet.indexOf(c.task.domainCode);
    const priority = contrastIdx >= 0 ? contrastingSet.length - contrastIdx : 0;
    return {
      ...c,
      score: priority * 10 + c.ig,
    };
  });
  scored.sort((a, b) => b.score - a.score || a.task.id.localeCompare(b.task.id));
  return scored.map((e, idx) => ({
    task: e.task,
    policy: "contrasting" as const,
    propensity: idx === 0 ? 1 - EPSILON_GREEDY + EPSILON_GREEDY / n : EPSILON_GREEDY / n,
    expectedInfoGainBits: e.ig,
    posteriorMean: e.posteriorMean,
    posteriorVariance: e.posteriorVariance,
    score: e.score,
    rank: idx + 1,
    reasonLabel: buildReasonLabel(e.posteriorVariance, "contrasting"),
  }));
}
