import { z } from "zod";
import {
  ABANDON_REASONS,
  FRICTION_POLAR_CHOICES,
  NEXT_STEP_CHOICES,
  RECORDED_EXIT_REASONS,
  stepResponseValueSchema,
  taskAttemptReflectionSchema,
  taskInteractionEventSchema,
  type CalibrationOutcome,
  type ExplorationTask,
  type PathwayBridge,
  type RubricCheck,
  type ScoringMode,
  type StepInputType,
  type StepResponseValue,
  type TaskAttempt,
  type TaskStep,
  type TradeoffValuePath,
} from "./types";

// ============================================================================
// WORK SAMPLES — Contracts (Teacher-Gated Debrief, Quick Instant Feedback,
// Interaction Events & Widget Registry)
// ----------------------------------------------------------------------------
// Module THUAN (khong "server-only").
// ============================================================================

// ---- 1) Micro-widget Registry dung chung cho 8 linh vuc --------------------

export const WORK_SAMPLE_WIDGET_TYPES = [
  "data_table_svg_bar",
  "anomaly_bar_table",
  "diagnostic_checklist",
  "filter_cards_table",
  "budget_allocator",
  "doc_rule_compare",
] as const;

export type WorkSampleWidgetType = (typeof WORK_SAMPLE_WIDGET_TYPES)[number];

export interface AnomalyBarTableSeriesItem {
  label: string;
  value: number;
  unit?: string;
  note?: string;
  optionId?: string;
}

export interface DataTableSvgBarWidgetConfig {
  widgetType: "data_table_svg_bar" | "anomaly_bar_table";
  title: string;
  unit: string;
  referenceLine?: number;
  referenceLabel?: string;
  series: AnomalyBarTableSeriesItem[];
  linkedStepId?: string;
}

export interface DiagnosticChecklistCardItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  metrics: { label: string; value: string }[];
}

export interface DiagnosticChecklistWidgetConfig {
  widgetType: "diagnostic_checklist";
  title: string;
  subtitle?: string;
  items: DiagnosticChecklistCardItem[];
  linkedStepId?: string;
}

export interface FilterCardsTableWidgetConfig {
  widgetType: "filter_cards_table";
  title: string;
  headers: string[];
  rows: string[][];
  filterColumnIndices: number[];
  linkedStepId?: string;
}

export interface BudgetAllocatorItem {
  id: string;
  group: string;
  label: string;
  cost: number;
  note?: string;
  optionId?: string;
}

export interface BudgetAllocatorWidgetConfig {
  widgetType: "budget_allocator";
  title: string;
  unit: string;
  totalBudget: number;
  ceilingBudget: number;
  reserveLabel: string;
  items: BudgetAllocatorItem[];
  linkedStepId?: string;
}

export interface DocRuleCompareTab {
  id: string;
  label: string;
  title: string;
  lines: string[];
}

export interface DocRuleCompareWidgetConfig {
  widgetType: "doc_rule_compare";
  title: string;
  tabs: DocRuleCompareTab[];
  linkedStepId?: string;
}

export interface SvgGridLegendItem {
  type: string;
  label: string;
  fill: string;
  symbol: string;
}

export interface SvgGridCell {
  x: number;
  y: number;
  id?: string;
  type: string;
  label: string;
  locked?: boolean;
  meta?: string;
  unlocksBlockId?: string;
}

export interface SvgGridStaticFeature {
  x: number;
  y: number;
  label: string;
  blocked: boolean;
  tag?: string;
}

export interface SvgGridPlaceableItem {
  itemId: string;
  label: string;
  spanCols: number;
  spanRows: number;
}

export interface SvgGridToggleWidgetConfig {
  widgetType: "svg_grid_toggle";
  title: string;
  interactionMode: "select_cells" | "ordered_path" | "place_items";
  /** Bat buoc <= 6 de vung cham tren man hinh 360px dat >= 44px. */
  cols: number;
  rows: number;
  cellAspect?: number;
  maxSelect?: number;
  startCellId?: string;
  scaleNote?: string;
  legend?: SvgGridLegendItem[];
  cells?: SvgGridCell[];
  staticFeatures?: SvgGridStaticFeature[];
  placeableItems?: SvgGridPlaceableItem[];
  linkedStepId?: string;
}

export type WorkSampleWidgetConfig =
  | DataTableSvgBarWidgetConfig
  | DiagnosticChecklistWidgetConfig
  | FilterCardsTableWidgetConfig
  | BudgetAllocatorWidgetConfig
  | DocRuleCompareWidgetConfig
  | SvgGridToggleWidgetConfig;

export type AnomalyBarTableWidgetConfig = DataTableSvgBarWidgetConfig;

// ---- 2) Public Task DTO (KHONG chua modelAnswer / optionSignal voi bai `deep`) ----

export type PublicTaskStep = Omit<TaskStep, "modelAnswer"> & {
  widget?: WorkSampleWidgetConfig;
};

/**
 * Ban cong khai cua `ExplorationTask` an toan de truyen qua RSC / JSON / cache.
 * - Cat sach `steps[].modelAnswer` va `steps[].options[].optionSignal`.
 * - GIU `optionFeedback` va `extraExample` cho bai ngan (`dilemma` / `spot_flaw`).
 */
export type PublicExplorationTask = Omit<ExplorationTask, "steps"> & {
  steps: PublicTaskStep[];
};

export function toPublicExplorationTask(
  task: ExplorationTask,
  widgetsByStepId?: Record<string, WorkSampleWidgetConfig>
): PublicExplorationTask {
  return {
    ...task,
    steps: task.steps.map(({ modelAnswer: _stripped, options, ...publicStep }) => {
      const widget = widgetsByStepId?.[publicStep.id];
      const safeOptions = options?.map(({ optionSignal: _sig, ...opt }) => opt);
      return {
        ...publicStep,
        ...(safeOptions ? { options: safeOptions } : {}),
        ...(widget ? { widget } : {}),
      };
    }),
  };
}

// ---- 3) Cong mo doi chieu theo lop (work_sample_debrief_gates) -------------

export interface WorkSampleDebriefGate {
  classId: string;
  taskId: string;
  isUnlocked: boolean;
  unlockedAt: string | null;
  unlockedBy: string | null;
  updatedAt: string;
}

// ---- 4) Payload doi chieu (CHI tra ve khi server gate mo + da nop) ---------

export interface DebriefStepComparison {
  stepId: string;
  order: number;
  title: string;
  inputType: StepInputType;
  scoringMode: ScoringMode;
  studentResponse: StepResponseValue;
  studentResponseLabel: string;
  /** Server tu cham cho buoc `exact`; `null` voi `tradeoff` / `effort_only` chua cham rubric. */
  calibrationOutcome: CalibrationOutcome | null;
  usedHint: boolean;
  modelAnswer: {
    debriefType: "standard" | "tradeoff_map";
    summary: string;
    exactValueLabel?: string;
    expertReasoning: string;
    commonMistake: string;
    rubricChecks?: RubricCheck[];
    valuePaths?: TradeoffValuePath[];
    teacherDiscussionPrompt?: string;
  };
}

export interface DebriefComparisonPayload {
  schemaVersion: 1;
  taskId: string;
  taskVersion: number;
  attemptId: string;
  studentCode: string;
  gateStatus: "unlocked";
  unlockedAt: string;
  fetchedAt: string;
  steps: DebriefStepComparison[];
  calibrationSummary: {
    matched: number;
    partial: number;
    missed: number;
    pendingOpenReview: number;
    tradeoffCount?: number;
    total: number;
  };
  hintSignalLabel: string | null;
  postTaskSummary: {
    disconfirmationInsight: string;
    microNextStep: string;
    pathwayBridge: PathwayBridge;
    parentSummarySnippet: string;
  };
}

// ---- 5) API Contract: Nop bai idempotent (POST /api/work-samples/attempts) -

export const workSampleAttemptPayloadSchema = z.object({
  attemptId: z.string().uuid(),
  studentCode: z.string().min(1),
  taskId: z.string().min(1),
  taskVersion: z.number().int().min(1),
  status: z.enum(["abandoned", "completed"]),
  abandonedAtStepId: z.string().nullable(),
  abandonReason: z.enum(ABANDON_REASONS).nullable(),
  stepResponses: z.record(z.string(), stepResponseValueSchema),
  usedHintStepIds: z.array(z.string()),
  timeSpentPerStepSec: z.record(z.string(), z.number().min(0)),
  totalActiveSec: z.number().int().min(0),
  rubricCheckResults: z.record(z.string(), z.record(z.string(), z.boolean())).optional(),
  reflection: taskAttemptReflectionSchema.nullable(),
  selectedMicroNextStep: z.boolean(),
  // Optional DS v2.0 telemetry & bandit metadata (legacy offline payloads without these still pass)
  stepDurationsMs: z.array(z.number().int().min(0)).optional(),
  hintClicksPerStep: z.array(z.number().int().min(0)).optional(),
  hintTimeToClickMs: z.array(z.number().int().min(0).nullable()).optional(),
  revisionCount: z.number().int().min(0).optional(),
  dropoffStep: z.number().int().min(1).nullable().optional(),
  offlineEventCount: z.number().int().min(0).optional(),
  visibilityHiddenCount: z.number().int().min(0).optional(),
  abandonLocalHour: z.number().int().min(0).max(23).nullable().optional(),
  recPolicy: z.string().max(40).nullable().optional(),
  recPropensity: z.number().gt(0).lte(1).nullable().optional(),
  // --- Revealed-preference fields (Spec v3.0) ---
  nextStepChoice: z.enum(NEXT_STEP_CHOICES).nullable().optional(),
  exitReason: z.enum(RECORDED_EXIT_REASONS).nullable().optional(),
  frictionPolarChoice: z.enum(FRICTION_POLAR_CHOICES).nullable().optional(),
  openedExtraExample: z.boolean().optional(),
  consequenceDwellSec: z.number().int().min(0).max(3600).optional(),
  interactionEvents: z.array(taskInteractionEventSchema).max(200).optional(),
});

export type WorkSampleSubmitRequest = z.infer<typeof workSampleAttemptPayloadSchema>;

export type WorkSampleSubmitError =
  | "unauthorized"
  | "student_code_mismatch"
  | "attempt_owner_conflict"
  | "task_not_found"
  | "anti_spam_rejected"
  | "invalid_input"
  | "server_error";

export interface WorkSampleSubmitResponse {
  ok: boolean;
  attemptId?: string;
  syncedAt?: string;
  alreadySubmitted?: boolean;
  debriefGateUnlocked?: boolean;
  debrief?: DebriefComparisonPayload | null;
  error?: WorkSampleSubmitError;
  retryable?: boolean;
}

// ---- 6) API Contract: Kiem tra trang thai / tai doi chieu (Student) --------

export type DebriefStatusResponse =
  | {
      ok: true;
      status: "unlocked";
      debrief: DebriefComparisonPayload;
    }
  | {
      ok: true;
      status: "locked";
      taskId: string;
      message: string;
      checkedAt: string;
    }
  | {
      ok: true;
      status: "not_submitted";
      taskId: string;
      message: string;
      checkedAt: string;
    }
  | {
      ok: false;
      error: "unauthorized" | "task_not_found" | "server_error";
    };

// ---- 7) API Contract: Giao vien mo / khoa lai cong doi chieu ---------------

export const setDebriefGateRequestSchema = z.object({
  classId: z.string().uuid(),
  taskId: z.string().min(1),
  isUnlocked: z.boolean(),
});

export type SetDebriefGateRequest = z.infer<typeof setDebriefGateRequestSchema>;

export interface SetDebriefGateResponse {
  ok: boolean;
  gate?: WorkSampleDebriefGate;
  error?: "unauthorized" | "forbidden_class" | "task_not_found" | "invalid_input" | "server_error";
}

// ---- 8) Client offline cache key spec --------------------------------------

export interface LocalWorkSampleQueueItem {
  schemaVersion: 2;
  studentCode: string;
  attempt: TaskAttempt;
  queuedAt: string;
}

export interface LocalDebriefCacheRecord {
  schemaVersion: 1;
  studentCode: string;
  taskId: string;
  taskVersion: number;
  payload: DebriefComparisonPayload;
  cachedAt: string;
}
