import { z } from "zod";
import type { DomainCode } from "../types";

// ============================================================================
// HIGH-FRICTION WORK SAMPLES — Types & Zod Schemas (Exploration Spec v2.0)
// ----------------------------------------------------------------------------
// Module THUAN (khong "server-only") — dung chung cho client (offline-first),
// Server Actions, repository, seed scripts va scripts/check-logic.ts.
// ============================================================================

export const WORK_SAMPLE_TRACKS = ["shared", "academic_only"] as const;
export type WorkSampleTrack = (typeof WORK_SAMPLE_TRACKS)[number];

export const STEP_INPUT_TYPES = [
  "number_calc",
  "single_choice",
  "multi_select",
  "ordered_list",
  "short_text",
  "offline_paper_confirm",
  "info_probe",
  "spatial_grid",
] as const;
export type StepInputType = (typeof STEP_INPUT_TYPES)[number];

export const SCORING_MODES = ["exact", "tradeoff", "effort_only"] as const;
export type ScoringMode = (typeof SCORING_MODES)[number];

export const CALIBRATION_OUTCOMES = ["matched", "partial", "missed"] as const;
export type CalibrationOutcome = (typeof CALIBRATION_OUTCOMES)[number];

export const TASK_ATTEMPT_STATUSES = ["in_progress", "abandoned", "completed"] as const;
export type TaskAttemptStatus = (typeof TASK_ATTEMPT_STATUSES)[number];

export const ABANDON_REASONS = [
  "lost_interest_or_too_hard",
  "interrupted_or_no_time",
  "technical_or_network_issue",
  "did_not_understand_prompt",
  "skipped_without_reason",
] as const;
export type AbandonReason = (typeof ABANDON_REASONS)[number];

/** Cap domain ma sat doi lap theo Spec v2.0 de goi y so sanh cam giac tuong doi. */
export const CONTRASTING_DOMAINS: Record<DomainCode, DomainCode[]> = {
  KHOA_HOC_KHAM_PHA: ["KINH_DOANH_DICH_VU", "NGHE_THUAT_SANG_TAO"],
  KY_THUAT_CONG_NGHE: ["XA_HOI_GIAO_DUC_NHAN_VAN", "NGHE_THUAT_SANG_TAO"],
  NONG_LAM_NGU_MOI_TRUONG: ["KY_THUAT_CONG_NGHE", "KINH_DOANH_DICH_VU"],
  KINH_DOANH_DICH_VU: ["KHOA_HOC_KHAM_PHA", "THE_CHAT_THU_CONG"],
  SUC_KHOE_CONG_DONG: ["THE_CHAT_THU_CONG", "NGHE_THUAT_SANG_TAO"],
  NGHE_THUAT_SANG_TAO: ["KHOA_HOC_KHAM_PHA", "SUC_KHOE_CONG_DONG"],
  XA_HOI_GIAO_DUC_NHAN_VAN: ["KY_THUAT_CONG_NGHE", "THE_CHAT_THU_CONG"],
  THE_CHAT_THU_CONG: ["KINH_DOANH_DICH_VU", "XA_HOI_GIAO_DUC_NHAN_VAN"],
};

export interface BaseDataBlock {
  /** Dung cho co che Information Gathering (`unlocksBlockId`). */
  id?: string;
  /** Neu true, client an block cho toi khi hoc sinh mo khoa qua buoc `info_probe`. */
  hiddenUntilUnlocked?: boolean;
}

export interface TableDataBlock extends BaseDataBlock {
  type: "table";
  title: string;
  headers: string[];
  rows: string[][];
}

export interface RuleCardDataBlock extends BaseDataBlock {
  type: "rule_card";
  title: string;
  items: string[];
}

export interface CalloutDataBlock extends BaseDataBlock {
  type: "callout";
  title: string;
  body: string;
  tone?: "info" | "warning" | "safety";
}

export type DataBlock = TableDataBlock | RuleCardDataBlock | CalloutDataBlock;

export interface StepOption {
  id: string;
  label: string;
  /** Co che 1 (info_probe): id cua DataBlock se duoc mo khoa khi chon phuong an nay. */
  unlocksBlockId?: string;
  /** Co che 2 (tradeoff): nhan gia tri dinh huong. */
  valueTag?: string;
  /** SERVER ONLY: tin hieu do quan trong cau hoi (server se strip truoc khi gui client). */
  optionSignal?: string;
}

export interface RubricCheck {
  id: string;
  label: string;
}

export interface TradeoffValuePath {
  optionId: string;
  valueLabel: string;
  upside: string;
  downside: string;
  careerSignal: string;
}

export interface StepModelAnswer {
  /** Mac dinh "standard" (v1); "tradeoff_map" danh cho buoc khong co dap an dung/sai. */
  debriefType?: "standard" | "tradeoff_map";
  summary: string;
  exactValue?: string | number | string[];
  tolerance?: number;
  expertReasoning: string;
  commonMistake: string;
  rubricChecks?: RubricCheck[];
  valuePaths?: TradeoffValuePath[];
  teacherDiscussionPrompt?: string;
}

export interface TaskStep {
  id: string;
  order: number;
  title: string;
  prompt: string;
  inputType: StepInputType;
  /** Mac dinh: "exact" cho buoc cau truc v1, "effort_only" cho info_probe/short_text/paper. */
  scoringMode?: ScoringMode;
  hint?: string;
  unit?: string;
  minChars?: number;
  maxChars?: number;
  minPaperConfirmSec?: number;
  /** Cho buoc `info_probe`: so luong lua chon mo khoa du lieu toi thieu / toi da. */
  minProbes?: number;
  maxProbes?: number;
  lockAfterConfirm?: boolean;
  options?: StepOption[];
  modelAnswer: StepModelAnswer;
}

export interface FrictionPromptOption {
  id: "energized" | "neutral" | "drained";
  label: string;
  fitWeight: number;
  /** Anh xa sang `TaskAttemptReflection.frictionTolerance` (1..5) de tuong thich v1. */
  mappedTolerance: 1 | 2 | 3 | 4 | 5;
}

export interface FrictionPromptConfig {
  question: string;
  options: FrictionPromptOption[];
}

export interface PathwayBridge {
  vocationalPath: string | null;
  academicPath: string;
  localJobExamples: string[];
  keyFoundationSkills: string[];
}

export interface PostTaskLoop {
  disconfirmationInsight: string;
  microNextStep: string;
  pathwayBridge: PathwayBridge;
  parentSummarySnippet: string;
}

/**
 * Dinh nghia nhiem vu trai nghiem nghe nghiep (Immutable Versioning).
 * Khong bao gio sua truc tiep ban da phat hanh; moi thay doi tang `version`
 * va dat `active = false` cho ban cu.
 */
export interface ExplorationTask {
  id: string;
  version: number;
  active: boolean;
  /** Mac dinh 1 cho cac bai Dot 1; 2 cho bai dung co che moi (info_probe / tradeoff / svg_grid_toggle). */
  schemaVersion?: 1 | 2;
  cognitiveMode?: string;
  domainCode: DomainCode;
  subDomainTag: string;
  track: WorkSampleTrack;
  estimatedMinutes: number;
  title: string;
  coreFriction: string;
  openingFraming: string;
  safetyDisclaimer: string | null;
  scenarioIntro: string;
  dataBlocks: DataBlock[];
  steps: TaskStep[];
  frictionPrompt: string;
  /** Tuy chon v2: cau hoi cam nhan 3 muc co fitWeight (+2 / 0 / -2). */
  frictionConfig?: FrictionPromptConfig | null;
  postTaskLoop: PostTaskLoop;
  contrastingDomainCodes: DomainCode[];
  createdAt?: string;
}

export interface InfoProbeResponseValue {
  selectedOptionIds: string[];
  unlockedBlockIds: string[];
}

export interface PlacedGridItem {
  itemId: string;
  x: number;
  y: number;
}

export type StepResponseValue =
  | string
  | number
  | string[]
  | boolean
  | null
  | InfoProbeResponseValue
  | PlacedGridItem[];

export interface TaskAttemptReflection {
  /** 1 = kiet suc/kho chiu voi ma sat nghe, 5 = thay hung thu/co nang luong */
  frictionTolerance: 1 | 2 | 3 | 4 | 5;
  perceivedDifficulty: 1 | 2 | 3 | 4 | 5;
  wouldTryAgain: boolean;
  optionalNote?: string;
  /** Tuy chon v2 khi tra loi `frictionConfig`: energized | neutral | drained */
  fitOptionId?: "energized" | "neutral" | "drained";
  /** Tuy chon v2: +2 / 0 / -2 */
  fitWeight?: number;
}

/**
 * Ban ghi luot lam nhiem vu cua hoc sinh.
 * Luu tach biet hoan toan voi bang `activity_logs` cu (3-5 phut).
 */
export interface TaskAttempt {
  attemptId: string;
  userId: string;
  taskId: string;
  taskVersion: number;
  status: TaskAttemptStatus;
  abandonedAtStepId: string | null;
  abandonReason: AbandonReason | null;
  stepResponses: Record<string, StepResponseValue>;
  usedHintStepIds: string[];
  timeSpentPerStepSec: Record<string, number>;
  totalActiveSec: number;
  rubricCheckResults: Record<string, Record<string, boolean>>;
  calibrationResults: Record<string, CalibrationOutcome>;
  reflection: TaskAttemptReflection | null;
  selectedMicroNextStep: boolean;
  // Data Science v2.0: 6 implicit telemetry fields + QC flags + bandit metadata (optional for legacy compat)
  stepDurationsMs?: number[];
  hintClicksPerStep?: number[];
  hintTimeToClickMs?: (number | null)[];
  revisionCount?: number;
  dropoffStep?: number | null;
  returnLatencySec?: number | null;
  offlineEventCount?: number;
  visibilityHiddenCount?: number;
  abandonLocalHour?: number | null;
  lowConfidence?: boolean;
  hintSeparation?: boolean;
  softDisconfirmation?: boolean;
  recPolicy?: "thompson" | "ucb" | "contrasting" | string | null;
  recPropensity?: number | null;
  /** null khi dang luu nhap cuc bo o localStorage chua dong bo len server. */
  syncedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type NewTaskAttempt = Omit<TaskAttempt, "createdAt" | "updatedAt">;

export type HintSignalType = "none" | "potential_needs_foundation";
export type AbandonmentSignalType = "none" | "neutral" | "soft_disconfirmation";

export interface ScoringSignalsResult {
  confidence: "normal" | "low_confidence";
  speedClickReasons: string[];
  hintSignal: HintSignalType;
  hintSignalLabel: string | null;
  abandonmentSignal: AbandonmentSignalType;
  calibrationSummary: {
    matched: number;
    partial: number;
    missed: number;
    total: number;
  };
}

// ---- Zod schemas cho validation tai boundary (Server Actions / sync / seed) ----

export const infoProbeResponseSchema = z.object({
  selectedOptionIds: z.array(z.string()),
  unlockedBlockIds: z.array(z.string()),
});

export const placedGridItemSchema = z.object({
  itemId: z.string().min(1),
  x: z.number().int().min(0).max(5),
  y: z.number().int().min(0).max(12),
});

export const stepResponseValueSchema = z.union([
  z.string(),
  z.number(),
  z.array(z.string()),
  z.boolean(),
  z.null(),
  infoProbeResponseSchema,
  z.array(placedGridItemSchema),
]);

export const taskAttemptReflectionSchema = z.object({
  frictionTolerance: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  perceivedDifficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  wouldTryAgain: z.boolean(),
  optionalNote: z.string().max(500).optional(),
  fitOptionId: z.enum(["energized", "neutral", "drained"]).optional(),
  fitWeight: z.number().min(-5).max(5).optional(),
});

export const taskAttemptSchema = z.object({
  attemptId: z.string().uuid(),
  userId: z.string().min(1),
  taskId: z.string().min(1),
  taskVersion: z.number().int().min(1),
  status: z.enum(TASK_ATTEMPT_STATUSES),
  abandonedAtStepId: z.string().nullable(),
  abandonReason: z.enum(ABANDON_REASONS).nullable(),
  stepResponses: z.record(z.string(), stepResponseValueSchema),
  usedHintStepIds: z.array(z.string()),
  timeSpentPerStepSec: z.record(z.string(), z.number().min(0)),
  totalActiveSec: z.number().int().min(0),
  rubricCheckResults: z.record(z.string(), z.record(z.string(), z.boolean())),
  calibrationResults: z.record(z.string(), z.enum(CALIBRATION_OUTCOMES)),
  reflection: taskAttemptReflectionSchema.nullable(),
  selectedMicroNextStep: z.boolean(),
  stepDurationsMs: z.array(z.number().int().min(0)).optional(),
  hintClicksPerStep: z.array(z.number().int().min(0)).optional(),
  hintTimeToClickMs: z.array(z.number().int().min(0).nullable()).optional(),
  revisionCount: z.number().int().min(0).optional(),
  dropoffStep: z.number().int().min(1).nullable().optional(),
  returnLatencySec: z.number().int().min(0).nullable().optional(),
  offlineEventCount: z.number().int().min(0).optional(),
  visibilityHiddenCount: z.number().int().min(0).optional(),
  abandonLocalHour: z.number().int().min(0).max(23).nullable().optional(),
  lowConfidence: z.boolean().optional(),
  hintSeparation: z.boolean().optional(),
  softDisconfirmation: z.boolean().optional(),
  recPolicy: z.string().max(40).nullable().optional(),
  recPropensity: z.number().gt(0).lte(1).nullable().optional(),
  syncedAt: z.string().nullable(),
});
