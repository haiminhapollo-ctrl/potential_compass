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
] as const;
export type StepInputType = (typeof STEP_INPUT_TYPES)[number];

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

export interface TableDataBlock {
  type: "table";
  title: string;
  headers: string[];
  rows: string[][];
}

export interface RuleCardDataBlock {
  type: "rule_card";
  title: string;
  items: string[];
}

export interface CalloutDataBlock {
  type: "callout";
  title: string;
  body: string;
  tone?: "info" | "warning" | "safety";
}

export type DataBlock = TableDataBlock | RuleCardDataBlock | CalloutDataBlock;

export interface StepOption {
  id: string;
  label: string;
}

export interface RubricCheck {
  id: string;
  label: string;
}

export interface StepModelAnswer {
  summary: string;
  exactValue?: string | number | string[];
  tolerance?: number;
  expertReasoning: string;
  commonMistake: string;
  rubricChecks?: RubricCheck[];
}

export interface TaskStep {
  id: string;
  order: number;
  title: string;
  prompt: string;
  inputType: StepInputType;
  hint?: string;
  unit?: string;
  minChars?: number;
  maxChars?: number;
  minPaperConfirmSec?: number;
  options?: StepOption[];
  modelAnswer: StepModelAnswer;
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
  postTaskLoop: PostTaskLoop;
  contrastingDomainCodes: DomainCode[];
  createdAt?: string;
}

export type StepResponseValue = string | number | string[] | boolean | null;

export interface TaskAttemptReflection {
  /** 1 = kiet suc/kho chiu voi ma sat nghe, 5 = thay hung thu/co nang luong */
  frictionTolerance: 1 | 2 | 3 | 4 | 5;
  perceivedDifficulty: 1 | 2 | 3 | 4 | 5;
  wouldTryAgain: boolean;
  optionalNote?: string;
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

export const taskAttemptReflectionSchema = z.object({
  frictionTolerance: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  perceivedDifficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  wouldTryAgain: z.boolean(),
  optionalNote: z.string().max(500).optional(),
});

export const taskAttemptSchema = z.object({
  attemptId: z.string().uuid(),
  userId: z.string().min(1),
  taskId: z.string().min(1),
  taskVersion: z.number().int().min(1),
  status: z.enum(TASK_ATTEMPT_STATUSES),
  abandonedAtStepId: z.string().nullable(),
  abandonReason: z.enum(ABANDON_REASONS).nullable(),
  stepResponses: z.record(
    z.string(),
    z.union([z.string(), z.number(), z.array(z.string()), z.boolean(), z.null()])
  ),
  usedHintStepIds: z.array(z.string()),
  timeSpentPerStepSec: z.record(z.string(), z.number().min(0)),
  totalActiveSec: z.number().int().min(0),
  rubricCheckResults: z.record(z.string(), z.record(z.string(), z.boolean())),
  calibrationResults: z.record(z.string(), z.enum(CALIBRATION_OUTCOMES)),
  reflection: taskAttemptReflectionSchema.nullable(),
  selectedMicroNextStep: z.boolean(),
  syncedAt: z.string().nullable(),
});
