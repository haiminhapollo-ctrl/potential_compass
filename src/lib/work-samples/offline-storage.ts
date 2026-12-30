import type {
  DebriefComparisonPayload,
  LocalDebriefCacheRecord,
  LocalWorkSampleQueueItem,
} from "./contracts";
import type { TaskAttempt } from "./types";

// ============================================================================
// OFFLINE DRAFT, QUEUE & DEBRIEF CACHE (localStorage) — Schema v2/v3
// ----------------------------------------------------------------------------
// - Co lap NGHIEM NGAT theo `studentCode` chuan hoa (`trim().toUpperCase()`),
//   giong mau `src/lib/offline/queue.ts` de tuyet doi khong day nham bai cua
//   hoc sinh A sang phien dang nhap cua hoc sinh B tren dien thoai dung chung.
// - Moi item trong hang doi deu gan `schemaVersion: 2` + `studentCode`.
// - Du lieu cu khong co tag `studentCode` se bi cach ly, KHONG bao gio tu flush.
// - Ho tro cache `DebriefComparisonPayload` cuc bo theo `studentCode` sau khi
//   giao vien mo cong tren Wi-Fi truong, de hoc sinh ve nha mat mang van doc duoc.
// - Ho tro inject `StorageLike` de kiem thu don vi thuan trong Node.js.
// ============================================================================

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const DRAFT_KEY_PREFIX = "pc_ws_draft_v3";
const PENDING_QUEUE_KEY_PREFIX = "pc_ws_pending_v3";
const DEBRIEF_CACHE_KEY_PREFIX = "pc_ws_debrief_v1";
const LEGACY_PENDING_KEY_PREFIX = "pc_ws_pending_v2";

export function normalizeWorkSampleStudentCode(code: string): string {
  return code.trim().toUpperCase();
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
    try {
      return globalThis.localStorage;
    } catch {
      return null;
    }
  }
  return null;
}

export function draftStorageKey(studentCode: string, taskId: string, taskVersion: number): string {
  return `${DRAFT_KEY_PREFIX}:${normalizeWorkSampleStudentCode(studentCode)}:${taskId}:v${taskVersion}`;
}

export function pendingQueueStorageKey(studentCode: string): string {
  return `${PENDING_QUEUE_KEY_PREFIX}:${normalizeWorkSampleStudentCode(studentCode)}`;
}

export function debriefCacheStorageKey(
  studentCode: string,
  taskId: string,
  taskVersion: number
): string {
  return `${DEBRIEF_CACHE_KEY_PREFIX}:${normalizeWorkSampleStudentCode(studentCode)}:${taskId}:v${taskVersion}`;
}

export function createInitialAttemptDraft(params: {
  attemptId: string;
  userId: string;
  taskId: string;
  taskVersion: number;
}): TaskAttempt {
  return {
    attemptId: params.attemptId,
    userId: params.userId,
    taskId: params.taskId,
    taskVersion: params.taskVersion,
    status: "in_progress",
    abandonedAtStepId: null,
    abandonReason: null,
    stepResponses: {},
    usedHintStepIds: [],
    timeSpentPerStepSec: {},
    totalActiveSec: 0,
    rubricCheckResults: {},
    calibrationResults: {},
    reflection: null,
    selectedMicroNextStep: false,
    stepDurationsMs: [],
    hintClicksPerStep: [],
    hintTimeToClickMs: [],
    revisionCount: 0,
    dropoffStep: null,
    returnLatencySec: null,
    offlineEventCount: 0,
    visibilityHiddenCount: 0,
    abandonLocalHour: null,
    lowConfidence: false,
    hintSeparation: false,
    softDisconfirmation: false,
    recPolicy: null,
    recPropensity: null,
    nextStepChoice: null,
    exitReason: null,
    frictionPolarChoice: null,
    isLowConfidence: false,
    openedExtraExample: false,
    consequenceDwellSec: 0,
    syncedAt: null,
  };
}

/** Luu nhap luot lam dang do theo dung `studentCode` (an toan khi quota day/private mode). */
export function saveAttemptDraft(
  attempt: TaskAttempt,
  studentCode?: string,
  storage?: StorageLike | null
): boolean {
  const store = resolveStorage(storage);
  const scope = normalizeWorkSampleStudentCode(studentCode || attempt.userId);
  if (!store || !scope) return false;
  try {
    const key = draftStorageKey(scope, attempt.taskId, attempt.taskVersion);
    store.setItem(key, JSON.stringify({ ...attempt, syncedAt: null }));
    return true;
  } catch {
    return false;
  }
}

/** Doc nhap luot lam dang do theo dung `studentCode`. */
export function loadAttemptDraft(
  studentCode: string,
  taskId: string,
  taskVersion: number,
  storage?: StorageLike | null
): TaskAttempt | null {
  const store = resolveStorage(storage);
  const scope = normalizeWorkSampleStudentCode(studentCode);
  if (!store || !scope) return null;
  try {
    const raw = store.getItem(draftStorageKey(scope, taskId, taskVersion));
    if (!raw) return null;
    return JSON.parse(raw) as TaskAttempt;
  } catch {
    return null;
  }
}

export function clearAttemptDraft(
  studentCode: string,
  taskId: string,
  taskVersion: number,
  storage?: StorageLike | null
): void {
  const store = resolveStorage(storage);
  const scope = normalizeWorkSampleStudentCode(studentCode);
  if (!store || !scope) return;
  try {
    store.removeItem(draftStorageKey(scope, taskId, taskVersion));
  } catch {
    // ignore storage errors
  }
}

function readRawQueueByCode(studentCode: string, store: StorageLike): LocalWorkSampleQueueItem[] {
  const normalized = normalizeWorkSampleStudentCode(studentCode);
  if (!normalized) return [];
  try {
    const raw = store.getItem(pendingQueueStorageKey(normalized));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalWorkSampleQueueItem =>
        Boolean(item) &&
        typeof item === "object" &&
        item.schemaVersion === 2 &&
        typeof item.studentCode === "string" &&
        item.studentCode.trim().length > 0 &&
        Boolean(item.attempt)
    );
  } catch {
    return [];
  }
}

/**
 * Chi tra ve cac ban ghi dang cho thuoc DUNG `studentCode` dang dang nhap.
 * Cac ban ghi khong co `studentCode` hoac thuoc ma khac tuyet doi khong duoc tra ve.
 */
export function listPendingWorkSampleItems(
  activeStudentCode: string,
  storage?: StorageLike | null
): LocalWorkSampleQueueItem[] {
  const store = resolveStorage(storage);
  const normalized = normalizeWorkSampleStudentCode(activeStudentCode);
  if (!store || !normalized) return [];
  return readRawQueueByCode(normalized, store).filter(
    (item) => normalizeWorkSampleStudentCode(item.studentCode) === normalized
  );
}

/** Helper tuong thich nguoc: chi tra ve `TaskAttempt[]` cua dung `studentCode`. */
export function listPendingTaskAttempts(
  activeStudentCode: string,
  storage?: StorageLike | null
): TaskAttempt[] {
  return listPendingWorkSampleItems(activeStudentCode, storage).map((item) => item.attempt);
}

/** Dem so ban ghi legacy (v2 khong co tag `studentCode`) dang bi cach ly neu co key cu. */
export function countLegacyUntaggedForUser(
  legacyUserId: string,
  storage?: StorageLike | null
): number {
  const store = resolveStorage(storage);
  if (!store || !legacyUserId) return 0;
  try {
    const raw = store.getItem(`${LEGACY_PENDING_KEY_PREFIX}:${legacyUserId}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

/**
 * Day 1 TaskAttempt vao hang doi cho dong bo (idempotent theo `attemptId`),
 * gan cung `schemaVersion: 2` + `studentCode` da chuan hoa.
 */
export function enqueuePendingTaskAttempt(
  attempt: TaskAttempt,
  studentCode?: string,
  storage?: StorageLike | null
): boolean {
  const store = resolveStorage(storage);
  const normalized = normalizeWorkSampleStudentCode(studentCode || attempt.userId);
  if (!store || !normalized) return false;
  try {
    const queue = readRawQueueByCode(normalized, store);
    const entry: LocalWorkSampleQueueItem = {
      schemaVersion: 2,
      studentCode: normalized,
      attempt: { ...attempt, syncedAt: null },
      queuedAt: new Date().toISOString(),
    };
    const idx = queue.findIndex((item) => item.attempt.attemptId === attempt.attemptId);
    if (idx >= 0) queue[idx] = entry;
    else queue.push(entry);
    store.setItem(pendingQueueStorageKey(normalized), JSON.stringify(queue));
    if (attempt.status !== "in_progress") {
      clearAttemptDraft(normalized, attempt.taskId, attempt.taskVersion, store);
    }
    return true;
  } catch {
    return false;
  }
}

export interface FlushWorkSampleSyncResult {
  ok: boolean;
  syncedAt?: string;
  alreadySubmitted?: boolean;
  retryable?: boolean;
  debrief?: DebriefComparisonPayload | null;
  error?: string;
}

export interface FlushPendingResult {
  synced: TaskAttempt[];
  failed: TaskAttempt[];
  /** Cac ban ghi bi server tu choi vinh vien (retryable === false) - tach rieng, KHONG xoa am tham thanh cong. */
  rejected: { attempt: TaskAttempt; error?: string }[];
  debriefs: DebriefComparisonPayload[];
}

/**
 * Dong bo tuan tu CHI cac item co `studentCode` khop `activeStudentCode`.
 * - Loi tam (`retryable !== false`) duoc giu trong hang doi de thu lai.
 * - Loi vinh vien (`retryable === false`) duoc dua ra khoi hang doi va bao trong `rejected`
 *   de UI hien canh bao (khong gia bao thanh cong).
 * - Neu server tra ve `debrief`, tu dong cache vao localStorage theo `studentCode`.
 */
export async function flushPendingTaskAttempts(
  activeStudentCode: string,
  syncFn: (item: LocalWorkSampleQueueItem) => Promise<FlushWorkSampleSyncResult>,
  storage?: StorageLike | null
): Promise<FlushPendingResult> {
  const store = resolveStorage(storage);
  const normalized = normalizeWorkSampleStudentCode(activeStudentCode);
  if (!store || !normalized) return { synced: [], failed: [], rejected: [], debriefs: [] };

  const allItems = readRawQueueByCode(normalized, store);
  const mine = allItems.filter(
    (item) => normalizeWorkSampleStudentCode(item.studentCode) === normalized
  );
  const others = allItems.filter(
    (item) => normalizeWorkSampleStudentCode(item.studentCode) !== normalized
  );

  const synced: TaskAttempt[] = [];
  const remaining: LocalWorkSampleQueueItem[] = [...others];
  const failed: TaskAttempt[] = [];
  const rejected: { attempt: TaskAttempt; error?: string }[] = [];
  const debriefs: DebriefComparisonPayload[] = [];

  for (const item of mine) {
    try {
      const res = await syncFn(item);
      if (res.ok) {
        const syncedAttempt: TaskAttempt = {
          ...item.attempt,
          syncedAt: res.syncedAt ?? new Date().toISOString(),
        };
        synced.push(syncedAttempt);
        if (res.debrief) {
          saveDebriefCache(normalized, res.debrief, store);
          debriefs.push(res.debrief);
        }
      } else if (res.retryable === false) {
        rejected.push({ attempt: item.attempt, error: res.error });
      } else {
        remaining.push(item);
        failed.push(item.attempt);
      }
    } catch {
      remaining.push(item);
      failed.push(item.attempt);
    }
  }

  try {
    if (remaining.length === 0) {
      store.removeItem(pendingQueueStorageKey(normalized));
    } else {
      store.setItem(pendingQueueStorageKey(normalized), JSON.stringify(remaining));
    }
  } catch {
    // ignore storage errors
  }

  return { synced, failed, rejected, debriefs };
}

/** Luu payload doi chieu da mo khoa vao localStorage theo dung `studentCode` de doc offline o nha. */
export function saveDebriefCache(
  studentCode: string,
  payload: DebriefComparisonPayload,
  storage?: StorageLike | null
): boolean {
  const store = resolveStorage(storage);
  const normalized = normalizeWorkSampleStudentCode(studentCode);
  if (!store || !normalized) return false;
  if (normalizeWorkSampleStudentCode(payload.studentCode) !== normalized) return false;
  try {
    const record: LocalDebriefCacheRecord = {
      schemaVersion: 1,
      studentCode: normalized,
      taskId: payload.taskId,
      taskVersion: payload.taskVersion,
      payload,
      cachedAt: new Date().toISOString(),
    };
    store.setItem(
      debriefCacheStorageKey(normalized, payload.taskId, payload.taskVersion),
      JSON.stringify(record)
    );
    return true;
  } catch {
    return false;
  }
}

/** Doc ban cache doi chieu theo dung `studentCode` (khong bao gio tra cache cua ma khac). */
export function loadDebriefCache(
  studentCode: string,
  taskId: string,
  taskVersion: number,
  storage?: StorageLike | null
): LocalDebriefCacheRecord | null {
  const store = resolveStorage(storage);
  const normalized = normalizeWorkSampleStudentCode(studentCode);
  if (!store || !normalized) return null;
  try {
    const raw = store.getItem(debriefCacheStorageKey(normalized, taskId, taskVersion));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalDebriefCacheRecord;
    if (
      !parsed ||
      parsed.schemaVersion !== 1 ||
      normalizeWorkSampleStudentCode(parsed.studentCode) !== normalized ||
      parsed.taskId !== taskId ||
      parsed.taskVersion !== taskVersion
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
