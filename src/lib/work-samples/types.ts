import { z } from "zod";
import type { DomainCode } from "../types";

// ============================================================================
// EXPLORATION TASKS & REVEALED-PREFERENCE ATTITUDE EVALUATION (Spec v3.0)
// ----------------------------------------------------------------------------
// Module THUAN (khong "server-only") — dung chung cho client (offline-first),
// Server Actions, repository, seed scripts va scripts/check-logic.ts.
// ============================================================================

export const TASK_FORMATS = ["dilemma", "spot_flaw", "deep"] as const;
export type TaskFormat = (typeof TASK_FORMATS)[number];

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

/** 4 ly do bat buoc tai ca 3 diem roi (khong co nut Bo qua). */
export const EXIT_REASONS = [
  "mismatch_work_style",
  "prompt_too_long_or_unclear",
  "tired_or_busy",
  "technical_or_network_issue",
] as const;
export type ExitReason = (typeof EXIT_REASONS)[number];

/** Nhan tieng Viet cho 4 ly do roi bat buoc. */
export const EXIT_REASON_OPTIONS: { value: ExitReason; label: string }[] = [
  { value: "mismatch_work_style", label: "Chưa hợp kiểu việc này" },
  { value: "prompt_too_long_or_unclear", label: "Đề hơi dài, khó hiểu" },
  { value: "tired_or_busy", label: "Hôm nay em bận hoặc mệt" },
  { value: "technical_or_network_issue", label: "Mạng yếu / lỗi máy" },
];

/** Tat ca gia tri exit_reason co the luu trong DB (gom ca dong tab/rot mang dot ngot). */
export const RECORDED_EXIT_REASONS = [...EXIT_REASONS, "abandoned_unexpected"] as const;
export type RecordedExitReason = (typeof RECORDED_EXIT_REASONS)[number];

/** Ma abandon_reason cu (giu tuong thich nguoc khi doc du lieu lich su). */
export const LEGACY_ABANDON_REASONS = [
  "lost_interest_or_too_hard",
  "interrupted_or_no_time",
  "did_not_understand_prompt",
  "skipped_without_reason",
] as const;

export const ABANDON_REASONS = [
  ...RECORDED_EXIT_REASONS,
  ...LEGACY_ABANDON_REASONS,
] as const;
export type AbandonReason = (typeof ABANDON_REASONS)[number];

/** 3 nut hanh dong that thay cho cau hoi cham sao. */
export const NEXT_STEP_CHOICES = ["try_more_harder", "switch_domain", "stop_today"] as const;
export type NextStepChoice = (typeof NEXT_STEP_CHOICES)[number];

export const NEXT_STEP_CHOICE_OPTIONS: { value: NextStepChoice; label: string; description: string }[] = [
  {
    value: "try_more_harder",
    label: "Thử thêm 1 ca khó hơn cùng kiểu việc này",
    description: "Đi thẳng sang bài trải nghiệm sâu hơn của nhóm này",
  },
  {
    value: "switch_domain",
    label: "Đổi sang kiểu việc khác",
    description: "Thử 1 tình huống có cách làm khác để so sánh",
  },
  {
    value: "stop_today",
    label: "Hôm nay dừng ở đây",
    description: "Lưu tiến độ, lần sau khám phá tiếp",
  },
];

/** Phan hoi 2 cuc cho cau hoi mat trai cu the (khong co nut trung lap o giua). */
export const FRICTION_POLAR_CHOICES = ["positive", "negative"] as const;
export type FrictionPolarChoice = (typeof FRICTION_POLAR_CHOICES)[number];

export interface FrictionPolarLabels {
  positiveLabel: string;
  negativeLabel: string;
}

/** Phan hoi tuc thi offline ("goc nhin nguoi trong nghe") cho cac bai ngan `dilemma` / `spot_flaw`. */
export interface InstantOptionFeedback {
  headline: string;
  consequence: string;
  tradeOff: string;
}

export const INTERACTION_EVENT_TYPES = [
  "task_opened",
  "step_viewed",
  "answer_changed",
  "hint_opened",
  "example_opened",
  "consequence_viewed",
  "friction_choice_set",
  "next_step_selected",
  "exit_reason_selected",
  "task_submitted",
  "task_abandoned",
  "workbench_simulated",
  "twist_viewed",
  "voluntary_pull_opened",
] as const;
export type InteractionEventType = (typeof INTERACTION_EVENT_TYPES)[number];

export interface TaskInteractionEvent {
  eventId: string;
  attemptId: string;
  userId: string;
  taskId: string;
  taskVersion: number;
  eventType: InteractionEventType;
  stepId: string | null;
  durationMs: number | null;
  meta: Record<string, string | number | boolean | null>;
  occurredAt: string;
  syncedAt?: string | null;
}

export const PAIRWISE_CHOICES = ["a", "b", "unclear"] as const;
export type PairwiseChoice = (typeof PAIRWISE_CHOICES)[number];

export interface PairwiseComparison {
  comparisonId: string;
  userId: string;
  domainA: DomainCode;
  domainB: DomainCode;
  taskAId: string | null;
  taskBId: string | null;
  choice: PairwiseChoice;
  decisionMs: number | null;
  createdAt: string;
}

export type EvidenceSource = TaskFormat | "pairwise";

export type DomainEvidenceStatus =
  | "unexplored"
  | "weak_single"
  | "conflicting"
  | "confirmed_positive"
  | "confirmed_negative";

export interface DomainEvidenceSummary {
  domain: DomainCode;
  status: DomainEvidenceStatus;
  label: string;
  positiveSources: EvidenceSource[];
  negativeSources: EvidenceSource[];
  /** 0 neu chua qua cong >= 2 nguon dong thuan hoac bi mau thuan; +-1 (2 bai ngan), +-2 (co `deep`). */
  netWeight: number;
  attemptCount: number;
  distinctDays: number;
  pairwiseWins: number;
  pairwiseLosses: number;
}

export interface TaskQualityAlert {
  taskId: string;
  taskTitle: string;
  domainCode: DomainCode;
  format: TaskFormat;
  totalAttempts: number;
  unclearCount: number;
  unclearRate: number;
}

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
  /** 'dilemma' / 'spot_flaw' (3-4 phut, phan hoi tuc thi) hoac 'deep' (10-12 phut, cong giao vien). */
  format: TaskFormat;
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
  /** Bat buoc cho MOI bai (ke ca bai `deep` cu): 2 nhan phan cuc khong co muc o giua. */
  frictionPolarChoices: FrictionPolarLabels;
  /** Chi dung cho `dilemma` & `spot_flaw`: phan hoi tuc thi offline cho tung optionId o buoc 1. */
  optionFeedback?: Record<string, InstantOptionFeedback>;
  /** Vi du tham khao tuy chon ("Xem them vi du") de ghi nhan dau vet thu dong. */
  extraExample?: string;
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

export interface WorkstationPerformanceMetrics {
  /** So lan bam nut chay thu / mo phong tren ban thao tac (tach khoi hung thu nghe). */
  simulationRuns: number;
  /** Co vuot qua kiem thu / mo phong sau khi dieu chinh hay khong. */
  stressTestPassed: boolean | null;
  /** Da xem tin nhan bien co giua ca hay chua. */
  inboxTwistViewed: boolean;
  /** So luot hoi thoai / ngay van hanh / diem mau thuan da xu ly. */
  interactionsCompleted: number;
}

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
  /** Phan ra cam xuc theo tung khau (v3.1): khau cuon nhat (tach khoi diem game). */
  mostEnergizingFacet?: string;
  /** Phan ra cam xuc theo tung khau (v3.1): khau de nan / muon bo ngang nhat. */
  mostDrainingFacet?: string;
  /** Tach bach tin hieu thao tac tren ban mo phong khoi tin hieu yeu thich nghe. */
  workstationMetrics?: WorkstationPerformanceMetrics;
}

/**
 * Ban ghi luot lam nhiem vu cua hoc sinh.
 * Luu tach biet hoan toan voi bang `activity_logs` cu (chi doc / archive).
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
  /** Hanh vi that sau khi lam bai: thu ca kho hon / doi kieu viec / dung hom nay. */
  nextStepChoice?: NextStepChoice | null;
  /** 4 ly do bat buoc tai ca 3 diem roi (+ abandoned_unexpected khi dong tab/rot mang). */
  exitReason?: RecordedExitReason | null;
  /** Phan hoi 2 cuc cho `frictionPrompt` (tuy chon, tin hieu yeu hon hanh vi that). */
  frictionPolarChoice?: FrictionPolarChoice | null;
  /** Server/engine gan co khi totalActiveSec < 10s (bai ngan) hoac < 60s / >50% buoc <10s (bai deep). */
  isLowConfidence?: boolean;
  /** Co mo "Xem them vi du" hay khong. */
  openedExtraExample?: boolean;
  /** So giay o lai doc phan "goc nhin nguoi trong nghe" sau khi chon dap an. */
  consequenceDwellSec?: number;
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

export const workstationMetricsSchema = z.object({
  simulationRuns: z.number().int().min(0).max(500),
  stressTestPassed: z.boolean().nullable(),
  inboxTwistViewed: z.boolean(),
  interactionsCompleted: z.number().int().min(0).max(500),
});

export const taskAttemptReflectionSchema = z.object({
  frictionTolerance: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  perceivedDifficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  wouldTryAgain: z.boolean(),
  optionalNote: z.string().max(500).optional(),
  fitOptionId: z.enum(["energized", "neutral", "drained"]).optional(),
  fitWeight: z.number().min(-5).max(5).optional(),
  mostEnergizingFacet: z.string().min(1).max(80).optional(),
  mostDrainingFacet: z.string().min(1).max(80).optional(),
  workstationMetrics: workstationMetricsSchema.optional(),
});

export const taskInteractionEventSchema = z.object({
  eventId: z.string().uuid(),
  attemptId: z.string().uuid(),
  taskId: z.string().min(1),
  taskVersion: z.number().int().min(1),
  eventType: z.enum(INTERACTION_EVENT_TYPES),
  stepId: z.string().nullable().default(null),
  durationMs: z.number().int().min(0).max(86_400_000).nullable().default(null),
  meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).default({}),
  occurredAt: z.string().datetime(),
});

export const pairwiseComparisonPayloadSchema = z.object({
  comparisonId: z.string().uuid(),
  studentCode: z.string().min(1),
  domainA: z.string().min(1),
  domainB: z.string().min(1),
  taskAId: z.string().nullable().default(null),
  taskBId: z.string().nullable().default(null),
  choice: z.enum(PAIRWISE_CHOICES),
  decisionMs: z.number().int().min(0).max(600_000).nullable().default(null),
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
  nextStepChoice: z.enum(NEXT_STEP_CHOICES).nullable().optional(),
  exitReason: z.enum(RECORDED_EXIT_REASONS).nullable().optional(),
  frictionPolarChoice: z.enum(FRICTION_POLAR_CHOICES).nullable().optional(),
  isLowConfidence: z.boolean().optional(),
  openedExtraExample: z.boolean().optional(),
  consequenceDwellSec: z.number().int().min(0).optional(),
  syncedAt: z.string().nullable(),
});
