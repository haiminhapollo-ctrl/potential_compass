import { z } from "zod";
import {
  stepResponseValueSchema,
  taskAttemptReflectionSchema,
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
// WORK SAMPLES — Phase 1 Contracts (Teacher-Gated Debrief & Widget Registry)
// ----------------------------------------------------------------------------
// Module THUAN (khong "server-only"), khong sua UI/types cu de giu tuong thich
// tuyet doi truoc khi duyet Pha 1.
//
// Muc tieu:
//   1) Registry `widgetType` dung chung cho 8 linh vuc (Pha 2 trien khai truoc
//      `anomaly_bar_table` cho `task_khoa_hoc_rain_log`).
//   2) DTO cong khai `PublicExplorationTask` LOAI BO HOAN TOAN `modelAnswer`
//      (bao gom summary, exactValue, tolerance, expertReasoning, commonMistake,
//      rubricChecks) khoi moi JSON / RSC / offline cache khi `is_unlocked=false`.
//   3) Hợp đồng `DebriefComparisonPayload` chi server tra ve khi:
//        - hoc sinh da nop xong (`status = 'completed'`), VA
//        - cong `work_sample_debrief_gates(class_id, task_id).is_unlocked = true`
//          (trong do `class_id` LUON tra tu ho so DB cua `session.id`).
//   4) Hợp đồng API cho:
//        - nop bai idempotent (kem kiem tra `studentCode` & quyen so huu `attemptId`)
//        - kiem tra trang thai / tai doi chieu (server-gated, khong polling)
//        - giao vien mo / khoa lai (`re-lock`) theo `(class_id, task_id)`.
// ============================================================================

// ---- 1) Micro-widget Registry dung chung cho 8 linh vuc --------------------

export const WORK_SAMPLE_WIDGET_TYPES = [
  /** Bang so lieu + bieu do cot SVG noi tuyen (<2KB) co tuy chon duong nguong net dut. (Pilot rain_log & Bai 2 dien) */
  "data_table_svg_bar",
  /** Alias tuong thich nguoc cho `task_khoa_hoc_rain_log` v2. */
  "anomaly_bar_table",
  /** The ca truc/chan doan xep doc 360px + nguong tham chieu. (Bai 1 Phong Y te) */
  "diagnostic_checklist",
  /** Bang du lieu co chip loc nhanh theo cot trang thai/kenh. (San sang cho Bai 3 POS) */
  "filter_cards_table",
  /** Bo chon hang muc ngan sach + thanh SVG nguong tran & du phong (<2KB). (Bai 4 Hoi trai) */
  "budget_allocator",
  /** So sanh 2-3 van ban/quy dinh dang tab xep gon 360px. (Bai 5 To roi, Bai 6 San da nang, san sang cho Bai 7) */
  "doc_rule_compare",
] as const;

export type WorkSampleWidgetType = (typeof WORK_SAMPLE_WIDGET_TYPES)[number];

export interface AnomalyBarTableSeriesItem {
  label: string;
  value: number;
  unit?: string;
  /** Chi dung de ve cot va hien ghi chu thuc dia; TUYET DOI khong gan co `isAnswer`/`isFaulty`. */
  note?: string;
  /** Cho phep cham de chon lam gia tri nhap cho buoc lien ket (vd step_1_faulty_day). */
  optionId?: string;
}

export interface DataTableSvgBarWidgetConfig {
  widgetType: "data_table_svg_bar" | "anomaly_bar_table";
  title: string;
  unit: string;
  /** Nguong tham chieu ve duong ngang net dut tren SVG (lay tu quy dinh cong khai, vd 4400 W). */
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
  /** Chi so cot dung de tao nut loc nhanh (vd cot kenh / trang thai). */
  filterColumnIndices: number[];
  linkedStepId?: string;
}

export interface BudgetAllocatorItem {
  id: string;
  group: string;
  label: string;
  cost: number;
  note?: string;
  /** Id tuy chon neu lien ket voi multi_select / single_choice. */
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

/** Alias giu tuong thich ten cu cho code da import. */
export type AnomalyBarTableWidgetConfig = DataTableSvgBarWidgetConfig;

// ---- 2) Public Task DTO (KHONG chua modelAnswer / optionSignal) ------------

/**
 * Buoc gui xuong client truoc khi giao vien mo cong doi chieu.
 * Giu lai `inputType`, `minChars`, `maxChars`, `minPaperConfirmSec`, `minProbes`,
 * `maxProbes`, `options` (DA BO `optionSignal`), `hint` de chay offline an toan.
 */
export type PublicTaskStep = Omit<TaskStep, "modelAnswer"> & {
  widget?: WorkSampleWidgetConfig;
};

/**
 * Ban cong khai cua `ExplorationTask` an toan de truyen qua RSC / JSON / cache.
 * - Cat sach `steps[].modelAnswer` va `steps[].options[].optionSignal`.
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
  /** Hien thi doc duoc cho hoc sinh (vd "Ngày 4", "200 mm", hoac doan tin da viet). */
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
  /** Da chuan hoa (`trim().toUpperCase()`), dung de khoa cache localStorage theo dung ma HS. */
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
  /** Bat buoc tag ma hoc sinh chuan hoa de server doi chieu voi phien dang nhap. */
  studentCode: z.string().min(1),
  taskId: z.string().min(1),
  taskVersion: z.number().int().min(1),
  status: z.enum(["abandoned", "completed"]),
  abandonedAtStepId: z.string().nullable(),
  abandonReason: z
    .enum([
      "lost_interest_or_too_hard",
      "interrupted_or_no_time",
      "technical_or_network_issue",
      "did_not_understand_prompt",
      "skipped_without_reason",
    ])
    .nullable(),
  stepResponses: z.record(z.string(), stepResponseValueSchema),
  usedHintStepIds: z.array(z.string()),
  timeSpentPerStepSec: z.record(z.string(), z.number().min(0)),
  totalActiveSec: z.number().int().min(0),
  /** Server se TU CHAM lai cho buoc cau truc; khong tin diem tu client. */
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
  /** true khi `attemptId` da ton tai va thuoc dung hoc sinh nay (idempotent replay). */
  alreadySubmitted?: boolean;
  /** Trang thai cong doi chieu cua lop ngay luc nop (khong kem modelAnswer neu locked). */
  debriefGateUnlocked?: boolean;
  /** Chi dinh kem khi `debriefGateUnlocked === true` va `status === 'completed'`. */
  debrief?: DebriefComparisonPayload | null;
  error?: WorkSampleSubmitError;
  retryable?: boolean;
}

// ---- 6) API Contract: Kiem tra trang thai / tai doi chieu (Student) --------
// GET /api/work-samples/debrief?taskId=<id>
// Luu y bao mat: KHONG nhan `classId` hay `studentCode` tu query param.
// Server tu tra `student.classId` va kiem tra `completed` attempt cua `session.id`.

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
// POST /api/teacher/work-samples/debrief-gate (hoac Server Action tuong duong)
// Bat buoc `requireTeacher()` va `ownsClass(session.schoolId, classId)`.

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

// ---- 8) Client offline cache key spec (Pha 2 ap dung) ----------------------

export interface LocalWorkSampleQueueItem {
  schemaVersion: 2;
  /** Chuan hoa `trim().toUpperCase()` giong `src/lib/offline/queue.ts`. */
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
